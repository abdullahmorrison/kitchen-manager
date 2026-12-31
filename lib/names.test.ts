import { expect, it } from "vitest";
import { keyOf, tidyName } from "./names";

it("sees past plurals, case and spacing", () => {
  for (const [a, b] of [["Lemon", " LEMONS"], ["Cherry tomatoes", "cherry tomato"], ["Blueberries", "blueberry"], ["Peaches", "peach"], ["Dairy & eggs", "dairy egg"]]) {
    expect(keyOf(a)).toBe(keyOf(b));
  }
});

it("keeps different things apart", () => {
  expect(keyOf("Hummus")).toBe("hummus");
  expect(keyOf("Rice")).not.toBe(keyOf("Rice vinegar"));
});

it("tidies what was typed", () => {
  expect(tidyName("  olive   oil ")).toBe("Olive oil");
});
