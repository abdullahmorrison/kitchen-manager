import { expect, it } from "vitest";
import { dollars, parsePrice } from "./money";

it("reads and writes prices", () => {
  expect(["$7.99", "7", " 4.5 ", "3,25", "", "free", "1.999"].map(parsePrice)).toEqual([799, 700, 450, 325, null, null, null]);
  expect(dollars(450)).toBe("$4.50");
});
