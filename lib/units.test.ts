import { expect, it } from "vitest";
import { readUnit, takesOf, unitWord } from "./units";

it("knows units by any spelling, and writes them for the number", () => {
  expect(["Tablespoons", "lbs", "cloves", "pinches", "leaves", "shrimp"].map(readUnit)).toEqual(["tbsp", "lb", "clove", "pinch", "leaf", undefined]);
  expect([unitWord("clove", 4), unitWord("cloves", 1), unitWord("bunch", 2), unitWord("g", 2)]).toEqual(["cloves", "clove", "bunches", "g"]);
});

it("counts whole things only", () => {
  expect([takesOf(2, ""), takesOf(1, "can"), takesOf(2, "fillets"), takesOf(3, "cloves"), takesOf(200, "g"), takesOf(null, "")]).toEqual([2, 1, 2, null, null, null]);
});
