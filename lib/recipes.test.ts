import { beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { dishes, items } from "@/db/schema";
import { getSteps } from "./cooking";
import { openDb, type Db } from "./db";
import { getDish } from "./dishes";
import { draftIngredient, emptyDraft, mentioned, suggestDescription, type Draft } from "./draft";
import { checkDraft, deleteRecipe, getDraft, saveRecipe } from "./recipes";
import { loadSample } from "./sample";
import { listShopping } from "./shopping";

let db: Db;
beforeEach(() => {
  db = openDb(":memory:");
  loadSample(db);
});
const idOf = (name: string) => db.select().from(dishes).where(eq(dishes.name, name)).get()!.id;

const pasta = (): Draft => ({
  ...emptyDraft(),
  name: "garlic butter shrimp pasta",
  course: "dinner",
  ingredients: ["200 g spaghetti", "300 g shrimp, peeled", "30 g butter", "5 cloves garlic", "1 lemon", "½ tsp chili flakes (optional)"].map((line, i) => draftIngredient(line, `k${i}`)),
  steps: [{ key: "a", text: "Boil the spaghetti for 9 minutes." }, { key: "b", text: "Melt the butter, then add the garlic and shrimp." }],
});

it("saves a new dish, using what's in the pantry and noting what isn't", () => {
  const dish = getDish(db, saveRecipe(db, pasta()))!;
  expect(dish).toMatchObject({ name: "Garlic butter shrimp pasta", description: "With spaghetti, shrimp, butter and garlic." });
  expect(dish.ingredients.map((i) => i.name)).toEqual(["Spaghetti", "Shrimp", "Butter", "Garlic", "Lemons", "Chili flakes"]);
  expect(dish.ingredients[1]).toMatchObject({ quantity: 300, unit: "g", note: "peeled", state: "out", takes: null });
  expect(dish.ingredients[4]).toMatchObject({ takes: 1 });
  expect(dish.readiness.missing).toEqual(["Spaghetti", "Shrimp"]);
  // New things are to buy for this dish, but don't fill up the Shopping list on their own.
  expect(listShopping(db).some((s) => s.name === "Shrimp")).toBe(false);
  const [boil, melt] = getSteps(db, dish.id);
  expect(boil.timer).toEqual({ label: "Boil", seconds: 540 });
  expect(melt.ingredientIds).toHaveLength(3);
});

describe("editing", () => {
  it("changes nothing when it's opened and saved again", () => {
    for (const name of ["Banana bread", "Turkey chili", "Salmon rice bowls", "Cocoa mug cake"]) {
      const strip = () => {
        const dish = getDish(db, idOf(name))!;
        const position = new Map(dish.ingredients.map((i) => [i.id, i.position]));
        return {
          ...dish,
          ingredients: dish.ingredients.map((i) => ({ ...i, id: 0 })),
          steps: getSteps(db, dish.id).map((s) => ({ ...s, id: 0, ingredientIds: s.ingredientIds.map((id) => position.get(id)) })),
        };
      };
      const before = strip();
      saveRecipe(db, checkDraft(getDraft(db, idOf(name))!), idOf(name));
      expect(strip()).toEqual(before);
    }
  });

  it("keeps a changed step's timer and ingredients in line with its words", () => {
    const draft = getDraft(db, idOf("Banana bread"))!;
    draft.steps[3] = { key: "x", text: "Bake for 40 minutes, then dust with cinnamon and flour." };
    saveRecipe(db, draft, idOf("Banana bread"));
    const last = getSteps(db, idOf("Banana bread"))[3];
    expect(last.timer).toEqual({ label: "Bake", seconds: 2400 });
    expect(last.ingredientIds).toHaveLength(1); // cinnamon isn't in it
  });

  it("changes a swap", () => {
    const draft = getDraft(db, idOf("Banana bread"))!;
    const buttermilk = draft.ingredients.find((i) => i.name === "Buttermilk")!;
    expect(buttermilk.swaps).toEqual(["milk + ½ lemon"]);
    buttermilk.swaps = ["greek yogurt"];
    saveRecipe(db, draft, idOf("Banana bread"));
    expect(getDish(db, idOf("Banana bread"))!.readiness.swaps).toEqual([{ ingredient: "Buttermilk", use: "Greek yogurt" }]);
  });

  it("updates what counts as low", () => {
    const draft = getDraft(db, idOf("Banana bread"))!;
    draft.ingredients.find((i) => i.name === "Eggs")!.amount = "5";
    saveRecipe(db, draft, idOf("Banana bread"));
    expect(listShopping(db).find((s) => s.name === "Eggs")?.reason).toBe("Not enough for banana bread");
    deleteRecipe(db, idOf("Banana bread"));
    expect(listShopping(db).some((s) => s.name === "Eggs")).toBe(false);
    expect(db.select().from(items).where(eq(items.name, "Vanilla")).get()).toBeDefined();
  });
});

it("tells which ingredients a step mentions", () => {
  const list = ["Chicken thighs", "Chicken broth", "Chili powder", "Lemons", "Olive oil"].map((name) => ({ key: name, name }));
  expect(mentioned("Rub the thighs with chili powder and lemon", list)).toEqual(["Chicken thighs", "Chili powder", "Lemons"]);
  expect(mentioned("Brown the chicken in the oil", list)).toEqual([]); // could be either
});

it("only suggests a description when there's something to say", () => {
  expect(suggestDescription([{ name: "Eggs", optional: false }])).toBe("");
});

it("turns down drafts that don't add up", () => {
  expect(() => checkDraft({ ...pasta(), course: "brunch" as never })).toThrow();
  expect(() => checkDraft({ ...pasta(), servings: 0 })).toThrow();
  expect(() => checkDraft({ ...pasta(), name: " " })).toThrow();
  expect(checkDraft(pasta())).toBeTruthy();
});
