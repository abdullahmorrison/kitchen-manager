import { beforeEach, expect, it } from "vitest";
import { openDb, type Db } from "./db";
import { getDish, listCourse } from "./dishes";
import { getDraft, saveRecipe } from "./recipes";
import { loadSample } from "./sample";
import { addTag, deleteTag, listTags, renameTag, tagDish } from "./tags";

let db: Db;
beforeEach(() => {
  db = openDb(":memory:");
  loadSample(db);
});
const tag = (name: string) => listTags(db).find((t) => t.name === name)!;
const names = (course: Parameters<typeof listCourse>[1], options?: Parameters<typeof listCourse>[2]) => listCourse(db, course, options).map((d) => d.name);

it("starts with a few tags and counts their dishes", () => {
  expect(listTags(db).map((t) => [t.name, t.dishes])).toEqual([["Quick", 3], ["Date night", 1], ["Comfort", 2], ["Meal prep", 2]]);
});

it("filters a section by tag", () => {
  expect(names("dinner", { tagId: tag("Date night").id })).toEqual(["Lemon garlic chicken"]);
  expect(names("dinner", { tagId: tag("Quick").id })).toEqual([]);
});

it("sorts a section by rating, with unrated dishes last", () => {
  const ratings = listCourse(db, "breakfast", { byRating: true }).map((d) => d.rating);
  expect(ratings).toEqual([4, 4, null]);
});

it("adds each name once, however it's written", () => {
  const spicy = addTag(db, " spicy ");
  expect(spicy.name).toBe("Spicy");
  expect(addTag(db, "SPICY")).toEqual(spicy);
});

it("won't rename a tag to one there already is, but can change its case", () => {
  expect(() => renameTag(db, tag("Quick").id, "comfort")).toThrow("already a tag called Comfort");
  renameTag(db, tag("Quick").id, "QUICK");
  expect(tag("QUICK").dishes).toBe(3);
});

it("deletes the tag and leaves the dishes", () => {
  const [chicken] = listCourse(db, "dinner");
  deleteTag(db, tag("Date night").id);
  expect(getDish(db, chicken.id)).toMatchObject({ name: "Lemon garlic chicken", tags: [] });
});

it("keeps a dish's tags when its recipe is changed", () => {
  const [chicken] = listCourse(db, "dinner");
  tagDish(db, chicken.id, tag("Quick").id, true);
  tagDish(db, chicken.id, tag("Quick").id, true);
  saveRecipe(db, getDraft(db, chicken.id)!, chicken.id);
  expect(getDish(db, chicken.id)!.tags.map((t) => t.name)).toEqual(["Quick", "Date night"]);
  tagDish(db, chicken.id, tag("Quick").id, false);
  expect(getDish(db, chicken.id)!.tags.map((t) => t.name)).toEqual(["Date night"]);
});
