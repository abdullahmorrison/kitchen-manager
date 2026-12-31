import { expect, it } from "vitest";
import { knownFood, unitFor } from "./foods";

it("knows where common things live and are sold", () => {
  expect(knownFood("Lemons")).toMatchObject({ place: "counter", aisle: "produce", counted: true });
  expect(knownFood("smoked paprika")).toMatchObject({ place: "spices", aisle: "spices" });
  expect(knownFood("Paper towels")).toMatchObject({ aisle: "household" });
  expect(knownFood("Quokka treats")).toBeUndefined();
});

it("goes by the most telling part of a name", () => {
  expect(knownFood("Unsalted butter")).toMatchObject({ aisle: "dairy" });
  expect(knownFood("Avocado oil")).toMatchObject({ aisle: "dry" });
  expect(knownFood("Coconut milk")).toMatchObject({ aisle: "canned" });
  expect(knownFood("Frozen pizza")).toMatchObject({ place: "freezer" });
  expect(knownFood("Chicken broth")).toMatchObject({ aisle: "canned" });
});

it("names a count of something", () => {
  expect(["Eggs", "Chicken thighs", "Black beans", "Salmon", "Swiss"].map(unitFor)).toEqual(["eggs", "thighs", "cans", "", ""]);
});
