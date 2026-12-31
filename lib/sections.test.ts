import { expect, it } from "vitest";
import { openDb } from "./db";
import { addSection, deleteSection, ensureSections, listSections, orderSections, pickSection, renameSection, type Section } from "./sections";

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

it("puts the sections in any order, adding new ones at the end", () => {
  const db = openDb(":memory:");
  const [produce, bakery, meat] = ensureSections(db);
  addSection(db, "garden");
  orderSections(db, [meat.id, produce.id, 999, meat.id]);
  const names = listSections(db).map((s) => s.name);
  expect(names.slice(0, 3)).toEqual([meat.name, produce.name, bakery.name]);
  expect(names.at(-1)).toBe("Garden");
});

it("keeps section names apart", () => {
  const db = openDb(":memory:");
  const [produce] = ensureSections(db);
  expect(() => addSection(db, "bakery")).toThrow("already a section called Bakery");
  expect(() => renameSection(db, produce.id, "Snack")).toThrow("already a section called Snacks");
  renameSection(db, produce.id, "PRODUCE");
  deleteSection(db, produce.id);
  expect(listSections(db).map((s) => s.name)).not.toContain("PRODUCE");
});
