import { inArray } from "drizzle-orm";
import { dishes, dishTags, ingredients, items, stepIngredients, steps, swapItems, swaps, tags, type Course, type Place, type State } from "@/db/schema";
import { dayOf } from "./dates";
import type { Db } from "./db";
import { ensureSections } from "./sections";
import { syncShopping } from "./shopping";

// A made-up kitchen to try the app with, loaded into an empty database when SAMPLE_KITCHEN is on.

type Item = [name: string, emoji: string, place: Place, section: string, cents: number, stock: State | { count: number; unit: string; restock: number }, useByDays?: number];
type Part = [item: string, quantity: number | null, unit: string, more?: { takes?: number; group?: string; optional?: true; swap?: [item: string, takes?: number][] }];
type Step = [text: string, uses?: string[], timer?: [label: string, minutes: number]];
type Dish = { name: string; description: string; course: Course; minutes: number; servings: number; rating?: number; photo?: string; tags?: string[]; parts: Part[]; steps: Step[] };

const ITEMS: Item[] = [
  ["Eggs", "🥚", "fridge", "Dairy and eggs", 499, { count: 3, unit: "eggs", restock: 12 }],
  ["Butter", "🧈", "fridge", "Dairy and eggs", 549, "have"],
  ["Milk", "🥛", "fridge", "Dairy and eggs", 429, "have", 6],
  ["Buttermilk", "🥛", "fridge", "Dairy and eggs", 299, "out"],
  ["Greek yogurt", "🥣", "fridge", "Dairy and eggs", 599, "have", 1],
  ["Cheddar", "🧀", "fridge", "Dairy and eggs", 449, "have", 20],
  ["Spinach", "🥬", "fridge", "Produce", 299, "have", 2],
  ["Chicken thighs", "🍗", "fridge", "Meat and seafood", 899, { count: 4, unit: "thighs", restock: 6 }, 3],
  ["Ground turkey", "🍖", "freezer", "Meat and seafood", 749, "have"],
  ["Salmon", "🐟", "freezer", "Meat and seafood", 1299, { count: 0, unit: "fillets", restock: 2 }],
  ["Bananas", "🍌", "counter", "Produce", 149, { count: 4, unit: "bananas", restock: 6 }],
  ["Lemons", "🍋", "counter", "Produce", 199, { count: 2, unit: "lemons", restock: 4 }],
  ["Avocados", "🥑", "counter", "Produce", 250, { count: 0, unit: "avocados", restock: 2 }],
  ["Onions", "🧅", "counter", "Produce", 199, { count: 3, unit: "onions", restock: 4 }],
  ["Garlic", "🧄", "counter", "Produce", 99, "low"],
  ["Sourdough", "🍞", "counter", "Bakery", 599, "have", 4],
  ["Jasmine rice", "🍚", "shelf", "Canned and dry goods", 699, "have"],
  ["Oats", "🌾", "shelf", "Canned and dry goods", 399, "have"],
  ["Flour", "🌾", "shelf", "Spices and baking", 449, "have"],
  ["Brown sugar", "🍚", "shelf", "Spices and baking", 299, "have"],
  ["Cocoa powder", "🍫", "shelf", "Spices and baking", 499, "have"],
  ["Walnuts", "🌰", "shelf", "Spices and baking", 699, "out"],
  ["Crushed tomatoes", "🥫", "shelf", "Canned and dry goods", 249, { count: 2, unit: "cans", restock: 2 }],
  ["Kidney beans", "🫘", "shelf", "Canned and dry goods", 129, { count: 1, unit: "cans", restock: 2 }],
  ["Soy sauce", "🫙", "shelf", "Canned and dry goods", 349, "have"],
  ["Honey", "🍯", "shelf", "Canned and dry goods", 599, "have"],
  ["Salt and pepper", "🧂", "spices", "Spices and baking", 399, "have"],
  ["Cinnamon", "🌿", "spices", "Spices and baking", 299, "have"],
  ["Chili powder", "🌶️", "spices", "Spices and baking", 329, "have"],
  ["Cumin", "🌿", "spices", "Spices and baking", 329, "have"],
  ["Baking soda", "🧂", "spices", "Spices and baking", 129, "have"],
  ["Vanilla", "🌼", "spices", "Spices and baking", 799, "have"],
];

const DISHES: Dish[] = [
  {
    name: "Overnight oats", description: "Creamy, chilled oats with banana and a warm hint of cinnamon.", course: "breakfast", minutes: 5, servings: 1, rating: 4, photo: "overnight-oats.jpg", tags: ["Quick", "Meal prep"],
    parts: [["Oats", 50, "g"], ["Milk", 120, "ml"], ["Greek yogurt", 60, "g"], ["Bananas", 1, "", { takes: 1 }], ["Cinnamon", 0.5, "tsp"], ["Honey", 1, "tsp", { optional: true }]],
    steps: [["Stir the oats, milk, yogurt and cinnamon together in a jar.", ["Oats", "Milk", "Greek yogurt", "Cinnamon"]], ["Cover and chill overnight."], ["Slice the banana on top and drizzle with honey.", ["Bananas", "Honey"]]],
  },
  {
    name: "Spinach omelette", description: "Soft, folded and full of greens.", course: "breakfast", minutes: 15, servings: 1, rating: 4, tags: ["Quick"],
    parts: [["Eggs", 2, "", { takes: 2 }], ["Spinach", 40, "g"], ["Cheddar", 30, "g", { optional: true }], ["Butter", 10, "g"], ["Salt and pepper", null, "to taste"]],
    steps: [["Whisk the eggs with salt and pepper.", ["Eggs", "Salt and pepper"]], ["Melt the butter and wilt the spinach.", ["Butter", "Spinach"]], ["Pour in the eggs. Cook gently until just set.", ["Eggs"], ["Cook", 3]], ["Add the cheddar, fold and serve.", ["Cheddar"]]],
  },
  {
    name: "Avocado toast", description: "Crisp sourdough with a bright, lemony finish.", course: "breakfast", minutes: 10, servings: 1,
    parts: [["Sourdough", 2, "slice"], ["Avocados", 1, "", { takes: 1 }], ["Lemons", 0.5, "", { takes: 0.5 }], ["Salt and pepper", null, "to taste"]],
    steps: [["Toast the sourdough.", ["Sourdough"]], ["Mash the avocado with lemon, salt and pepper.", ["Avocados", "Lemons", "Salt and pepper"]], ["Pile it on the toast."]],
  },
  {
    name: "Turkey chili", description: "Smoky, slow-simmered and deeply warming.", course: "lunch", minutes: 50, servings: 4, rating: 4, photo: "turkey-chili.jpg", tags: ["Comfort", "Meal prep"],
    parts: [["Chili powder", 2, "tbsp", { group: "Spice mix" }], ["Cumin", 1, "tbsp", { group: "Spice mix" }], ["Ground turkey", 500, "g", { group: "Base" }], ["Onions", 1, "", { takes: 1, group: "Base" }], ["Garlic", 3, "clove", { group: "Base" }], ["Crushed tomatoes", 1, "can", { takes: 1, group: "Cans" }], ["Kidney beans", 1, "can", { takes: 1, group: "Cans", optional: true }]],
    steps: [["Chop the onion and garlic. Soften them in a pot.", ["Onions", "Garlic"], ["Soften", 6]], ["Add the turkey and brown it.", ["Ground turkey"], ["Brown", 8]], ["Stir in the chili powder and cumin.", ["Chili powder", "Cumin"]], ["Add the tomatoes and beans. Let it simmer for 30 minutes.", ["Crushed tomatoes", "Kidney beans"], ["Simmer", 30]]],
  },
  {
    name: "Lemon garlic chicken", description: "Golden, crispy chicken in a bright lemon butter sauce.", course: "dinner", minutes: 35, servings: 2, rating: 5, photo: "lemon-garlic-chicken.jpg", tags: ["Date night"],
    parts: [["Chicken thighs", 4, "", { takes: 4 }], ["Spinach", 100, "g"], ["Butter", 20, "g"], ["Jasmine rice", 150, "g"], ["Garlic", 4, "clove"], ["Lemons", 1, "", { takes: 1 }], ["Salt and pepper", null, "to taste"]],
    steps: [["Start the rice. Season the chicken and sear it skin side down.", ["Jasmine rice", "Chicken thighs", "Salt and pepper"], ["Sear", 8]], ["Add the garlic, lemon and butter. Let it simmer for 10 minutes.", ["Garlic", "Lemons", "Butter"], ["Simmer", 10]], ["Stir in the spinach until it wilts.", ["Spinach"]], ["Serve over the rice."]],
  },
  {
    name: "Salmon rice bowls", description: "Crispy salmon with a sticky glaze.", course: "dinner", minutes: 30, servings: 2, rating: 4,
    parts: [["Salmon", 2, "fillet", { takes: 2 }], ["Jasmine rice", 150, "g"], ["Avocados", 1, "", { takes: 1 }], ["Soy sauce", 3, "tbsp"], ["Brown sugar", 1, "tbsp", { swap: [["Honey"]] }]],
    steps: [["Cook the rice.", ["Jasmine rice"], ["Cook", 15]], ["Whisk the soy sauce and brown sugar.", ["Soy sauce", "Brown sugar"]], ["Sear the salmon, then glaze it.", ["Salmon"], ["Sear", 6]], ["Slice the avocado and build the bowls.", ["Avocados"]]],
  },
  {
    name: "Banana bread", description: "Dark, tender and better the next day.", course: "dessert", minutes: 70, servings: 8, rating: 5, photo: "banana-bread.jpg",
    parts: [["Flour", 250, "g", { group: "Dry" }], ["Brown sugar", 150, "g", { group: "Dry" }], ["Baking soda", 1, "tsp", { group: "Dry" }], ["Bananas", 3, "", { takes: 3, group: "Wet" }], ["Eggs", 2, "", { takes: 2, group: "Wet" }], ["Buttermilk", 120, "ml", { group: "Wet", swap: [["Milk"], ["Lemons", 0.5]] }], ["Butter", 115, "g", { group: "Wet" }], ["Vanilla", 1, "tsp", { group: "Wet" }], ["Walnuts", 50, "g", { group: "Topping", optional: true }]],
    steps: [["Heat the oven to 175°C. Whisk the flour, sugar and baking soda.", ["Flour", "Brown sugar", "Baking soda"]], ["Mash the bananas. Melt the butter and beat in the eggs, buttermilk and vanilla.", ["Bananas", "Butter", "Eggs", "Buttermilk", "Vanilla"]], ["Fold the wet into the dry and scrape into a loaf tin. Scatter the walnuts.", ["Walnuts"]], ["Bake until a skewer comes out clean.", [], ["Bake", 55]]],
  },
  {
    name: "Cocoa mug cake", description: "Warm, gooey and gone in a minute.", course: "treats", minutes: 5, servings: 1, rating: 3, tags: ["Quick", "Comfort"],
    parts: [["Flour", 3, "tbsp"], ["Cocoa powder", 2, "tbsp"], ["Brown sugar", 2, "tbsp"], ["Milk", 4, "tbsp"], ["Butter", 1, "tbsp"]],
    steps: [["Melt the butter in a mug, then stir in everything else.", ["Butter", "Flour", "Cocoa powder", "Brown sugar", "Milk"]], ["Microwave for 1 minute. Let it rest before eating.", [], ["Microwave", 1]]],
  },
];

/** Fill an empty database. Does nothing if there's anything in it. */
export function loadSample(db: Db, now = new Date()) {
  db.transaction((tx) => {
    if (tx.select().from(items).limit(1).get() || tx.select().from(dishes).limit(1).get()) return;
    const sectionIds = new Map(ensureSections(tx).map((s) => [s.name, s.id]));
    const itemIds = new Map(
      ITEMS.map(([name, emoji, place, section, priceCents, stock, useByDays]) => {
        const useBy = useByDays === undefined ? null : dayOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() + useByDays));
        const kept = typeof stock === "string" ? { state: stock } : { count: stock.count, unit: stock.unit, restockCount: stock.restock };
        return [name, tx.insert(items).values({ name, emoji, place, sectionId: sectionIds.get(section), priceCents, useBy, ...kept }).returning().get().id];
      }),
    );
    for (const { parts, steps: method, tags: labels = [], ...dish } of DISHES) {
      const dishId = tx.insert(dishes).values(dish).returning().get().id;
      for (const { id: tagId } of labels.length ? tx.select().from(tags).where(inArray(tags.name, labels)).all() : []) tx.insert(dishTags).values({ dishId, tagId }).run();
      const partIds = new Map<string, number>();
      parts.forEach(([item, quantity, unit, { swap, ...more } = {}], position) => {
        const { id } = tx.insert(ingredients).values({ dishId, itemId: itemIds.get(item)!, position, quantity, unit, ...more }).returning().get();
        partIds.set(item, id);
        if (!swap) return;
        const swapId = tx.insert(swaps).values({ ingredientId: id }).returning().get().id;
        tx.insert(swapItems).values(swap.map(([name, takes]) => ({ swapId, itemId: itemIds.get(name)!, takes }))).run();
      });
      method.forEach(([text, uses = [], timer], position) => {
        const { id } = tx.insert(steps).values({ dishId, position, text, timerLabel: timer?.[0], timerSeconds: timer && timer[1] * 60 }).returning().get();
        if (uses.length) tx.insert(stepIngredients).values(uses.map((name) => ({ stepId: id, ingredientId: partIds.get(name)! }))).run();
      });
    }
    syncShopping(tx, now);
  });
}
