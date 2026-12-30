import { expect, it } from "vitest";
import { mealtime } from "./clock";

it("opens the section for the time of day", () => {
  const course = (hour: number) => mealtime(new Date(2027, 0, 5, hour)).course;
  expect([3, 4, 10, 11, 15, 16, 23].map(course)).toEqual(["dinner", "breakfast", "breakfast", "lunch", "lunch", "dinner", "dinner"]);
});
