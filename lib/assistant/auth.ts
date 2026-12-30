import { createHash, randomBytes, randomInt } from "node:crypto";
import { and, asc, eq, gt, lt, or } from "drizzle-orm";
import { assistants, connectCodes } from "@/db/schema";
import type { Db, Tx } from "../db";

// A small OAuth server for the one person whose kitchen this is. Instead of a password, connecting takes a code shown
// in the app's Settings, which only someone who can already open the app can see.

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
export const TYPED_MINUTES = 10;
const MOST_TRIES = 5;
const ACCESS_SECONDS = 3600;

/** Every app is the same client: who may connect is decided by the code, and where the answer goes by the list below. */
export const CLIENT_ID = "kitchen-assistant";

const CALLBACKS = ["https://claude.ai/api/mcp/auth_callback", "https://claude.com/api/mcp/auth_callback"];

/** Where the answer may be sent: Claude, or a program on the computer that's asking. */
export const mayReturnTo = (uri: string) => CALLBACKS.includes(uri) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?\/callback$/.test(uri);

const hash = (secret: string) => createHash("sha256").update(secret).digest("base64url");
const newKey = () => randomBytes(32).toString("base64url");

/** A code to type while connecting an assistant. It replaces the last one. */
export function newTypedCode(db: Db, now = Date.now()) {
  const code = String(randomInt(1e8)).padStart(8, "0");
  db.transaction((tx) => {
    tx.delete(connectCodes).where(or(eq(connectCodes.kind, "typed"), lt(connectCodes.until, now))).run();
    tx.insert(connectCodes).values({ hash: hash(code), kind: "typed", until: now + TYPED_MINUTES * MINUTE }).run();
  });
  return code;
}

/** Trade the typed code for one the app can use. Nothing if it's wrong, too old, or was guessed at too often. */
export function acceptTypedCode(db: Db, typed: string, { redirectUri, challenge }: { redirectUri: string; challenge: string }, now = Date.now()) {
  return db.transaction((tx) => {
    const waiting = tx.select().from(connectCodes).where(and(eq(connectCodes.kind, "typed"), gt(connectCodes.until, now), lt(connectCodes.wrongTries, MOST_TRIES))).get();
    if (!waiting) return undefined;
    if (waiting.hash !== hash(typed.replace(/\D/g, ""))) {
      tx.update(connectCodes).set({ wrongTries: waiting.wrongTries + 1 }).where(eq(connectCodes.hash, waiting.hash)).run();
      return undefined;
    }
    tx.delete(connectCodes).where(eq(connectCodes.hash, waiting.hash)).run();
    const code = newKey();
    tx.insert(connectCodes).values({ hash: hash(code), kind: "app", until: now + MINUTE, redirectUri, challenge }).run();
    return code;
  }, { behavior: "immediate" });
}

export type Keys = { access_token: string; token_type: "Bearer"; expires_in: number; refresh_token: string; scope: string };
export const SCOPE = "kitchen";

function makeKeys(now: number) {
  const access = newKey(), refresh = newKey();
  const keys: Keys = { access_token: access, token_type: "Bearer", expires_in: ACCESS_SECONDS, refresh_token: refresh, scope: SCOPE };
  return { keys, row: { accessHash: hash(access), accessUntil: now + ACCESS_SECONDS * 1000, refreshHash: hash(refresh), refreshUntil: now + 90 * DAY, usedAt: now } };
}

/** An app trades its code for keys, proving it's the one that asked (PKCE). */
export function redeemCode(db: Db, { code, redirectUri, verifier }: { code: string; redirectUri: string; verifier: string }, now = Date.now()): Keys | undefined {
  return db.transaction((tx) => {
    const found = tx.delete(connectCodes).where(and(eq(connectCodes.hash, hash(code)), eq(connectCodes.kind, "app"))).returning().get();
    if (!found || found.until < now || found.redirectUri !== redirectUri || found.challenge !== hash(verifier)) return undefined;
    const { keys, row } = makeKeys(now);
    tx.insert(assistants).values({ ...row, name: redirectUri.startsWith("https://claude.") ? "Claude" : "Computer app" }).run();
    return keys;
  }, { behavior: "immediate" });
}

/** New keys for old. */
export function refreshKeys(db: Db, refresh: string, now = Date.now()): Keys | undefined {
  return db.transaction((tx) => {
    const key = hash(refresh);
    const found = tx
      .select()
      .from(assistants)
      .where(or(and(eq(assistants.refreshHash, key), gt(assistants.refreshUntil, now)), and(eq(assistants.oldRefreshHash, key), gt(assistants.oldRefreshUntil, now))))
      .get();
    if (!found) return undefined;
    const { keys, row } = makeKeys(now);
    // A second try with the old key doesn't give it any longer.
    const oldRefreshUntil = found.refreshHash === key ? now + MINUTE : found.oldRefreshUntil;
    tx.update(assistants).set({ ...row, oldRefreshHash: key, oldRefreshUntil }).where(eq(assistants.id, found.id)).run();
    return keys;
  }, { behavior: "immediate" });
}

/** Whether a request carries a key that works right now. */
export function mayUse(db: Db, authorization: string | null, now = Date.now()) {
  const key = /^Bearer ([\w-]{20,100})$/i.exec(authorization ?? "")?.[1];
  if (!key) return false;
  const found = db.select().from(assistants).where(and(eq(assistants.accessHash, hash(key)), gt(assistants.accessUntil, now))).get();
  if (!found) return false;
  if (now - found.usedAt > MINUTE) db.update(assistants).set({ usedAt: now }).where(eq(assistants.id, found.id)).run();
  return true;
}

export const listAssistants = (db: Tx) => db.select({ id: assistants.id, name: assistants.name, usedAt: assistants.usedAt }).from(assistants).orderBy(asc(assistants.id)).all();

/** Its keys stop working right away. */
export function disconnect(db: Tx, id: number) {
  db.delete(assistants).where(eq(assistants.id, id)).run();
}
