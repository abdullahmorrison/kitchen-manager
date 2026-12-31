import { expect, it } from "vitest";
import { latest, record, since, version } from "./activity";
import { openDb } from "./db";

const MINUTE = 60_000, NOW = 1_800_000_000_000;
const did = (title: string) => ({ title, lines: [] });

it("tells what's new, and forgets what's old", () => {
  const db = openDb(":memory:");
  expect(latest(db)).toBe(0);
  record(db, "Claude", did("one"), NOW);
  const from = latest(db);
  record(db, "Gemini", did("two"), NOW + MINUTE);
  expect(since(db, from, NOW + 2 * MINUTE).map((n) => [n.who, n.what.title])).toEqual([["Gemini", "two"]]);
  // A phone that was away for long isn't told about everything.
  expect(since(db, 0, NOW + 10.5 * MINUTE).map((n) => n.what.title)).toEqual(["two"]);
});

it("notices any change", () => {
  const db = openDb(":memory:");
  const before = version(db);
  expect(version(db)).toBe(before);
  record(db, "Claude", did("one"));
  expect(version(db)).not.toBe(before);
});
