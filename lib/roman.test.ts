import { expect, it } from "vitest";
import { roman } from "./roman";

it("counts in Roman numerals", () => {
  expect([1, 4, 9, 14, 40, 58].map(roman)).toEqual(["I", "IV", "IX", "XIV", "XL", "LVIII"]);
});
