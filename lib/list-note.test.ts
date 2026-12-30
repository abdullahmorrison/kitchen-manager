import { expect, it } from "vitest";
import { listNote } from "./list-note";

it("says what joins the list and why", () => {
  expect(listNote([], [])).toBeUndefined();
  expect(listNote(["Eggs"], [])).toBe("Eggs ran out, so that’s on your list");
  expect(listNote(["Eggs"], ["Butter"])).toBe("Eggs ran out and butter is low, so both are on your list");
  expect(listNote(["Eggs", "Flour", "Milk"], ["Bananas"])).toBe("Eggs, flour and milk ran out and bananas are low, so they’re on your list");
});
