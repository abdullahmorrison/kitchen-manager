import { expect, it } from "vitest";
import { findTimer } from "./timers";

it("finds the time in a step and what it's for", () => {
  expect(findTimer("Add the garlic, lemon and butter. Let it simmer for 10 minutes.")).toEqual({ label: "Simmer", seconds: 600 });
  expect(findTimer("Bake at 350°F for 50-60 mins, until golden.")).toEqual({ label: "Bake", seconds: 3600 });
  expect(findTimer("Chill for 1 hour and 30 minutes")).toEqual({ label: "Chill", seconds: 5400 });
  expect(findTimer("Give it 45 seconds.")).toEqual({ label: "Timer", seconds: 45 });
  expect(findTimer("Fold in 2 eggs.")).toBeUndefined();
});
