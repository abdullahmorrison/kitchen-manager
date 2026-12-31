import { createHash } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { openDb, type Db } from "../db";
import { acceptTypedCode, disconnect, listAssistants, mayReturnTo, mayUse, newTypedCode, redeemCode, refreshKeys } from "./auth";

const NOW = 1_800_000_000_000, MINUTE = 60_000, DAY = 1440 * MINUTE;
const redirectUri = "https://claude.ai/api/mcp/auth_callback";
const verifier = "v".repeat(43);
const challenge = createHash("sha256").update(verifier).digest("base64url");
let db: Db;
beforeEach(() => {
  db = openDb(":memory:");
});
const accept = (typed: string, now = NOW) => acceptTypedCode(db, typed, { redirectUri, challenge }, now);
const connect = () => redeemCode(db, { code: accept(newTypedCode(db, NOW))!, redirectUri, verifier }, NOW)!;
const works = (key: string, now = NOW) => mayUse(db, `Bearer ${key}`, now);

it("only answers to Claude or a program on the same computer", () => {
  expect([redirectUri, "http://localhost:3118/callback", "http://127.0.0.1/callback"].every(mayReturnTo)).toBe(true);
  expect(["https://claude.ai.evil.example/api/mcp/auth_callback", `${redirectUri}?x=1`, "https://localhost/callback", "http://localhost@evil.example/callback", "http://localhost:1/callback#x", "javascript:alert(1)"].some(mayReturnTo)).toBe(false);
});

describe("the typed code", () => {
  it("works once, with or without a space", () => {
    const code = newTypedCode(db, NOW);
    expect(code).toMatch(/^\d{8}$/);
    expect(accept(`${code.slice(0, 4)} ${code.slice(4)}`)).toBeTruthy();
    expect(accept(code)).toBeUndefined();
  });

  it("runs out, and is replaced by the next one", () => {
    const first = newTypedCode(db, NOW);
    expect(accept(first, NOW + 11 * MINUTE)).toBeUndefined();
    newTypedCode(db, NOW);
    expect(accept(first)).toBeUndefined();
  });

  it("can't be guessed at more than a few times", () => {
    const code = newTypedCode(db, NOW);
    const wrong = code === "00000000" ? "11111111" : "00000000";
    for (let i = 0; i < 5; i++) expect(accept(wrong)).toBeUndefined();
    expect(accept(code)).toBeUndefined();
  });
});

describe("the app's code", () => {
  const redeem = (change: object, now = NOW) => redeemCode(db, { code: accept(newTypedCode(db, NOW))!, redirectUri, verifier, ...change }, now);

  it("only works for the app that asked, once, right away", () => {
    expect(redeem({ verifier: "x".repeat(43) })).toBeUndefined();
    expect(redeem({ redirectUri: "http://localhost/callback" })).toBeUndefined();
    expect(redeem({}, NOW + 2 * MINUTE)).toBeUndefined();
    const code = accept(newTypedCode(db, NOW))!;
    expect(redeemCode(db, { code, redirectUri, verifier }, NOW)).toBeTruthy();
    expect(redeemCode(db, { code, redirectUri, verifier }, NOW)).toBeUndefined();
  });

  it("isn't the typed code", () => {
    expect(redeemCode(db, { code: newTypedCode(db, NOW), redirectUri, verifier }, NOW)).toBeUndefined();
  });
});

describe("keys", () => {
  it("open the kitchen for an hour, then are renewed", () => {
    const keys = connect();
    expect(works(keys.access_token)).toBe(true);
    expect(works(keys.refresh_token)).toBe(false);
    expect(works(keys.access_token, NOW + 61 * MINUTE)).toBe(false);
    const next = refreshKeys(db, keys.refresh_token, NOW + 61 * MINUTE)!;
    expect(works(next.access_token, NOW + 62 * MINUTE)).toBe(true);
    // The old one works for another minute, for an answer that got lost.
    expect(refreshKeys(db, keys.refresh_token, NOW + 61.5 * MINUTE)).toBeTruthy();
    expect(refreshKeys(db, keys.refresh_token, NOW + 63 * MINUTE)).toBeUndefined();
  });

  it("stop when they're not used for a long time, or are disconnected", () => {
    const keys = connect();
    expect(refreshKeys(db, keys.refresh_token, NOW + 91 * DAY)).toBeUndefined();
    const [claude] = listAssistants(db);
    expect(claude.name).toBe("Claude");
    disconnect(db, claude.id);
    expect(works(keys.access_token)).toBe(false);
    expect(refreshKeys(db, keys.refresh_token, NOW)).toBeUndefined();
  });

  it("are needed", () => {
    expect([null, "", "Bearer ", "Bearer undefined", "Basic abc"].some((header) => mayUse(db, header))).toBe(false);
  });
});
