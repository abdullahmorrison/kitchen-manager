import { expect, it } from "vitest";
import { dayOf, useByNote } from "./dates";

const NOW = new Date(2027, 0, 5, 23, 30);

it("uses the local day", () => {
  expect(dayOf(NOW)).toBe("2027-01-05");
});

it("gets more pressing as the day comes closer", () => {
  expect(["2027-01-12", "2027-01-08", "2027-01-06", "2027-01-05", "2027-01-03"].map((d) => useByNote(d, NOW))).toEqual([
    "Use by Jan 12",
    "Use soon, 3 days left",
    "Use by tomorrow",
    "Use today",
    "Past its date, Jan 3",
  ]);
});
