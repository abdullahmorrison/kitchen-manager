import { expect, it } from "vitest";
import { openDb } from "./db";
import { ensureSections, pickSection, type Section } from "./sections";

it("starts a new kitchen with the usual sections, once", () => {
  const db = openDb(":memory:");
  const first = ensureSections(db);
  expect(first[0].name).toBe("Produce");
  expect(ensureSections(db)).toEqual(first);
});

it("finds the section that sells something, whatever the sections are called", () => {
  const sections: Section[] = ["Fruit and veg", "Butcher", "Eggs & dairy"].map((name, i) => ({ id: i + 1, name, position: i }));
  expect(["Lemons", "Bacon", "Milk", "Paper towels", "Quokka treats"].map((n) => pickSection(sections, n))).toEqual([1, 2, 3, null, null]);
});
