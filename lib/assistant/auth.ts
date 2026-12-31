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

/** Every app is the same client: who may connect is decided by the code, and the sign-in page says where the answer goes. */
export const CLIENT_ID = "kitchen-assistant";

const KNOWN: [name: string, host: RegExp][] = [
  ["Claude", /^claude\.(ai|com)$/],
  ["Gemini", /^oauth-redirect(-sandbox|-test)?\.googleusercontent\.com$/],
  ["ChatGPT", /^chatgpt\.com$/],
];
const NOT_APPS = /^(javascript|data|vbscript|file|blob|about|ftp|wss?):$/;

/**
 * Who an answer sent to this address goes to: a website over HTTPS, a program on the computer that's asking, or an app
 * with links of its own. Nothing if it shouldn't be sent there.
 */
export function recipient(redirectUri: string): { name: string; known: boolean } | undefined {
  const url = redirectUri.length <= 500 ? URL.parse(redirectUri) : null;
  if (!url || url.hash || url.username || url.password || NOT_APPS.test(url.protocol)) return undefined;
  if (url.protocol === "http:") return ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ? { name: "Computer app", known: true } : undefined;
  if (url.protocol !== "https:") return /^[a-z][a-z0-9.+-]*:\/\//.test(redirectUri) ? { name: url.protocol.slice(0, -1), known: false } : undefined;
  const known = KNOWN.find(([, host]) => host.test(url.hostname));
  return known ? { name: known[0], known: true } : { name: url.hostname, known: false };
}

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

function accessKey(now: number, refresh: string) {
  const access = newKey();
  const keys: Keys = { access_token: access, token_type: "Bearer", expires_in: ACCESS_SECONDS, refresh_token: refresh, scope: SCOPE };
  return { keys, row: { accessHash: hash(access), accessUntil: now + ACCESS_SECONDS * 1000, refreshUntil: now + 90 * DAY, usedAt: now } };
}

/** An app trades its code for keys, proving it's the one that asked (PKCE). */
export function redeemCode(db: Db, { code, redirectUri, verifier }: { code: string; redirectUri: string; verifier: string }, now = Date.now()): Keys | undefined {
  return db.transaction((tx) => {
    const found = tx.delete(connectCodes).where(and(eq(connectCodes.hash, hash(code)), eq(connectCodes.kind, "app"))).returning().get();
    if (!found || found.until < now || found.redirectUri !== redirectUri || found.challenge !== hash(verifier)) return undefined;
    const refresh = newKey();
    const { keys, row } = accessKey(now, refresh);
    tx.insert(assistants).values({ ...row, refreshHash: hash(refresh), name: recipient(redirectUri)?.name ?? "An assistant" }).run();
    return keys;
  }, { behavior: "immediate" });
}

/** A new key for the next hour. The one it's asked for with stays the same, as some assistants (Gemini) never take a new one. */
export function refreshKeys(db: Db, refresh: string, now = Date.now()): Keys | undefined {
  const { keys, row } = accessKey(now, refresh);
  const found = db.update(assistants).set(row).where(and(eq(assistants.refreshHash, hash(refresh)), gt(assistants.refreshUntil, now))).returning().get();
  return found && keys;
}

/** The assistant whose key a request carries, if it works right now. */
export function whoIs(db: Db, authorization: string | null, now = Date.now()) {
  const key = /^Bearer ([\w-]{20,100})$/i.exec(authorization ?? "")?.[1];
  if (!key) return undefined;
  const found = db.select().from(assistants).where(and(eq(assistants.accessHash, hash(key)), gt(assistants.accessUntil, now))).get();
  if (!found) return undefined;
  if (now - found.usedAt > MINUTE) db.update(assistants).set({ usedAt: now }).where(eq(assistants.id, found.id)).run();
  return { id: found.id, name: found.name };
}

export const listAssistants = (db: Tx) => db.select({ id: assistants.id, name: assistants.name, usedAt: assistants.usedAt }).from(assistants).orderBy(asc(assistants.id)).all();

/** Its keys stop working right away. */
export function disconnect(db: Tx, id: number) {
  db.delete(assistants).where(eq(assistants.id, id)).run();
}
