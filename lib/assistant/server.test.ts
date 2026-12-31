import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { beforeEach, describe, expect, it } from "vitest";
import { since } from "../activity";
import { openDb, type Db } from "../db";
import { getDish } from "../dishes";
import { listPantry } from "../pantry";
import { loadSample } from "../sample";
import { listShopping } from "../shopping";
import { findDish } from "./find-dish";
import { kitchenServer } from "./server";

let db: Db, client: Client;
beforeEach(async () => {
  db = openDb(":memory:");
  loadSample(db);
  const [mine, theirs] = InMemoryTransport.createLinkedPair();
  client = new Client({ name: "test", version: "1" });
  await Promise.all([kitchenServer(db, "Claude").connect(theirs), client.connect(mine)]);
});

async function call(name: string, args: Record<string, unknown> = {}) {
  const { content, isError } = (await client.callTool({ name, arguments: args })) as { content: { text: string }[]; isError?: boolean };
  if (isError) throw new Error(content[0].text);
  return JSON.parse(content[0].text);
}
const inPantry = (name: string) => listPantry(db).find((i) => i.name === name);
const toBuy = () => listShopping(db).filter((s) => s.status === "open").map((s) => s.name);

it("says of every tool whether it only looks, changes or removes", async () => {
  const { tools } = await client.listTools();
  expect(tools).toHaveLength(14);
  for (const { title, description, annotations } of tools) expect({ title, description, annotations }).toMatchObject({ title: expect.any(String), description: expect.any(String), annotations: { readOnlyHint: expect.any(Boolean), openWorldHint: false } });
});

describe("the pantry", () => {
  it("takes a whole list at once and marks it to check", async () => {
    const { added } = await call("add_to_pantry", { items: [{ name: "bell peppers", count: 3 }, { name: "flour" }, { name: "egg", count: 6 }, { name: "Peas", place: "freezer", use_by: "2030-01-01" }] });
    expect(added).toMatchObject([{ name: "Bell peppers", count: 3, place: "fridge" }, { name: "Flour", state: "have" }, { name: "Eggs", count: 9 }, { name: "Peas", place: "freezer" }]);
    expect(listPantry(db).filter((i) => i.toCheck)).toHaveLength(4);
  });

  it("puts what they're out of on Shopping", async () => {
    await call("update_pantry_item", { name: "eggs", state: "out" });
    expect(inPantry("Eggs")).toMatchObject({ count: 0, state: "out" });
    await call("update_pantry_item", { name: "butter", state: "low" });
    expect(toBuy()).toEqual(expect.arrayContaining(["Eggs", "Butter"]));
  });

  it("changes only what it's told to", async () => {
    const before = inPantry("Greek yogurt")!;
    await call("update_pantry_item", { name: "greek yogurt", state: "low" });
    expect(inPantry("Greek yogurt")).toMatchObject({ place: before.place, useBy: before.useBy, state: "low" });
  });

  it("removes all of them or none", async () => {
    await expect(call("remove_from_pantry", { names: ["Cheddar", "Unicorn"] })).rejects.toThrow("Unicorn isn’t in the pantry");
    expect(inPantry("Cheddar")).toBeDefined();
    await call("remove_from_pantry", { names: ["Cheddar"] });
    expect(inPantry("Cheddar")).toBeUndefined();
  });
});

describe("shopping", () => {
  it("adds, buys and takes off", async () => {
    await call("add_to_shopping", { items: [{ name: "Paper towels", section: "household", price: 7.99 }, { name: "Bagels" }] });
    expect(listShopping(db).find((s) => s.name === "Paper towels")).toMatchObject({ section: "Household", priceCents: 799 });
    expect(listShopping(db).find((s) => s.name === "Bagels")).toMatchObject({ section: "Bakery" });
    await call("change_shopping", { names: ["bagels"], change: "bought" });
    expect(inPantry("Bagels")).toMatchObject({ state: "have" });
    await call("change_shopping", { names: ["Paper towels"], change: "take_off" });
    expect(toBuy()).not.toContain("Paper towels");
    await expect(call("add_to_shopping", { items: [{ name: "Milk", section: "Garage" }] })).rejects.toThrow("no section called Garage");
  });

  it("adds what a dish is missing", async () => {
    await call("remove_from_pantry", { names: ["Salmon"] });
    expect(toBuy()).not.toContain("Salmon");
    await call("shop_for_dish", { dish: "salmon rice bowls" });
    expect(listShopping(db).find((s) => s.name === "Salmon")).toMatchObject({ status: "open", reason: "For salmon rice bowls" });
    expect(toBuy().filter((n) => n === "Avocados")).toHaveLength(1);
  });

  it("remembers a price it isn't told again", async () => {
    await call("add_to_shopping", { items: [{ name: "Butter" }] });
    expect(listShopping(db).find((s) => s.name === "Butter")).toMatchObject({ priceCents: 549 });
  });
});

describe("dishes", () => {
  it("finds what can be cooked now", async () => {
    const { dishes } = await call("list_dishes", { course: "dinner", can_cook_now: true });
    expect(dishes.map((d: { dish: string }) => d.dish)).toEqual(["Lemon garlic chicken"]);
  });

  it("reads a recipe, resized", async () => {
    const recipe = await call("get_dish", { dish: "chili", servings: 8 });
    expect(recipe).toMatchObject({ dish: "Turkey chili", servings: 8 });
    expect(recipe.ingredients.find((i: { name: string }) => i.name === "Ground turkey")).toMatchObject({ amount: "1000 g", group: "Base", at_home: true });
  });

  const pasta = { name: "Shrimp pasta", course: "dinner", ingredients: [{ name: "Shrimp", amount: "300 grams", note: "peeled" }, { name: "butter", amount: "2 tablespoons" }, { name: "Lemon", amount: "1", optional: true }], steps: ["Melt the butter for 2 minutes.", "Add the shrimp."], tags: ["Quick", "seafood"], rating: 4 };

  it("saves one, then changes just a part of it", async () => {
    await call("add_dish", pasta);
    const id = findDish(db, "shrimp pasta").id;
    expect(getDish(db, id)).toMatchObject({ rating: 4, tags: [{ name: "Quick" }, { name: "Seafood" }], ingredients: [{ name: "Shrimp", quantity: 300, unit: "g", note: "peeled" }, { name: "Butter", quantity: 2, unit: "tbsp" }, { name: "Lemons", optional: true }] });
    await call("change_dish", { dish: "shrimp pasta", minutes: 20, tags: [] });
    expect(getDish(db, id)).toMatchObject({ name: "Shrimp pasta", minutes: 20, tags: [], rating: 4 });
    expect((await call("get_dish", { dish: "shrimp pasta" })).steps).toEqual(pasta.steps);
    await expect(call("add_dish", pasta)).rejects.toThrow("already a dish called Shrimp pasta");
  });

  it("asks which one when a name isn't clear", async () => {
    await call("add_dish", { ...pasta, name: "Chicken soup" });
    await expect(call("delete_dish", { dish: "chicken" })).rejects.toThrow("Chicken soup, Lemon garlic chicken");
    await call("delete_dish", { dish: "chicken soup" });
    await expect(call("get_dish", { dish: "chicken soup" })).rejects.toThrow("no dish called");
  });

  it("marks one as cooked", async () => {
    await expect(call("cooked_dish", { dish: "banana bread", ran_out: ["salmon"] })).rejects.toThrow("doesn’t use salmon");
    expect(inPantry("Eggs")!.count).toBe(3);
    await call("cooked_dish", { dish: "banana bread", ran_out: ["butter"], rating: 5, leftover_servings: 6 });
    expect(inPantry("Eggs")!.count).toBe(1);
    expect(inPantry("Banana bread")).toMatchObject({ count: 6, unit: "servings" });
    expect(toBuy()).toContain("Butter");
  });
});

it("shows what it does, but not what it looks at or can't do", async () => {
  await call("list_pantry");
  await expect(call("remove_from_pantry", { names: ["Unicorn"] })).rejects.toThrow();
  expect(since(db, 0)).toEqual([]);
  await call("add_to_pantry", { items: [{ name: "Bell peppers", count: 3 }, { name: "Butter", state: "low" }] });
  await call("update_pantry_item", { name: "eggs", count: 1 });
  await call("add_to_shopping", { items: [{ name: "Paper towels", price: 7.99 }] });
  await call("cooked_dish", { dish: "cocoa mug cake" });
  const news = since(db, 0);
  expect(news.map((n) => [n.who, n.what.title, n.what.href])).toEqual([["Claude", "Add to pantry", "/pantry"], ["Claude", "Change in the pantry", "/pantry"], ["Claude", "Add to Shopping", "/shopping"], ["Claude", "Cooked cocoa mug cake", "/pantry"]]);
  expect(news[0].what.lines).toMatchObject([{ name: "Bell peppers", detail: "Fridge", amount: "3 peppers" }, { name: "Butter", amount: "Low" }]);
  expect(news[1].what.lines).toMatchObject([{ name: "Eggs", detail: "Fridge · was 3 eggs", amount: "1 egg" }]);
  expect(news[2].what.lines).toMatchObject([{ name: "Paper towels", detail: "Household", amount: "$7.99" }]);
});
