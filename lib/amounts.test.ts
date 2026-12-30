import { describe, expect, it } from "vitest";
import { formatAmount, formatMinutes } from "./amounts";

describe("formatAmount", () => {
  it("writes amounts the way recipes do", () => {
    expect(formatAmount(0.5, "tsp")).toBe("½ tsp");
    expect(formatAmount(3, "")).toBe("3");
    expect(formatAmount(null, "to taste", 2)).toBe("to taste");
  });

  it("scales with servings", () => {
    expect(formatAmount(1, "tsp", 1.5)).toBe("1½ tsp");
    expect(formatAmount(4, "cloves", 1 / 3)).toBe("1⅓ cloves");
    expect(formatAmount(225, "g", 1.5)).toBe("338 g");
    expect(formatAmount(1, "", 1 / 8)).toBe("0.13");
  });

  it("doesn't lose a whole number to rounding", () => {
    expect(formatAmount(3, "", (1 / 3) * 0.9999999)).toBe("1");
  });
});

it("formatMinutes splits off hours", () => {
  expect([5, 60, 70].map(formatMinutes)).toEqual(["5 min", "1 hr", "1 hr 10 min"]);
});
