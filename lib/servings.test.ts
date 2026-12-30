import { expect, it } from "vitest";
import { parseServings } from "./servings";

it("takes only sensible servings", () => {
  expect(parseServings("4")).toBe(4);
  expect(["0", "-1", "1.5", "100", "many", "", undefined, ["2", "3"]].map(parseServings)).toEqual(Array(8).fill(undefined));
});
