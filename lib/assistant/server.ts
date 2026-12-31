import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { COURSES, dishes, items, PLACES, STATES, type Activity, type State } from "@/db/schema";
import { record } from "../activity";
import { formatAmount, formatMinutes } from "../amounts";
import { config } from "../config";
import { finishCooking, getSteps, whatYouUsed } from "../cooking";
import { dayOf } from "../dates";
import type { Db, Tx } from "../db";
import { getDish, listCourse, notOnList, shopFor, type Dish } from "../dishes";
import { emptyDraft, writeAmount, type Draft, type DraftIngredient } from "../draft";
import { KitchenError } from "../errors";
import { knownFood } from "../foods";
import { parseAmount } from "../ingredient-line";
import { findItem } from "../items";
import { dollars } from "../money";
import { keyOf } from "../names";
import { addItem, editItem, listPantry, removeItem, type Amount, type PantryItem } from "../pantry";
import { PLACE_LABELS } from "../places";
import { checkDraft, deleteRecipe, getDraft, saveRecipe } from "../recipes";
import { listSections } from "../sections";
import { addByHand, checkOff, listShopping, removeForGood, setSkipped, takeOff, uncheck } from "../shopping";
import { addTag, listTags, tagDish } from "../tags";
import { findDish } from "./find-dish";

const name = z.string().trim().min(1).max(80);
const dishName = z.string().trim().min(1).max(120);
const useBy = z.iso.date().describe("Use-by day, as YYYY-MM-DD");
const count = z.number().min(0).max(9999).describe("How many there are, for things that are counted, like eggs or cans");
const state = z.enum(STATES).describe("For things that aren't counted, like flour or butter");
const place = z.enum(PLACES).describe("Where it's kept");

const INSTRUCTIONS = `This is the kitchen app of the person you're talking to: what's in their pantry, their shopping list, and the dishes they cook.

- Things are either counted (eggs, cans) or just have, low or out (flour, butter). Never invent a count: if they don't say how many, leave it out.
- Names match whatever the plural or capitals. Use plain names, such as "Chicken thighs", with the brand only if they care about it.
- When they list many things at once, add them all in one call. What you add is marked in the app for them to check, so tell them they can fix it there.
- Shopping fills itself from the pantry: what runs low or out lands there on its own. Only add to it what they ask for.
- After they cook a dish, use cooked_dish instead of changing each ingredient. It takes counted things off by itself.
- Before deleting a dish, make sure that's what they want.`;

const kept = ({ count, state, unit }: { count: number | null; state: State; unit: string }) => (count === null ? { state } : { count, ...(unit && { unit }), state });

const summary = (dish: Dish) => ({
  dish: dish.name, course: dish.course, minutes: dish.minutes, rating: dish.rating, tags: dish.tags.map((t) => t.name),
  can_cook_now: !dish.readiness.missing.length,
  ...(dish.readiness.missing.length && { to_buy: dish.readiness.missing }),
  ...(dish.readiness.swaps.length && { using_instead: dish.readiness.swaps.map((s) => `${s.use} for ${s.ingredient.toLowerCase()}`) }),
});

const pantryItem = (db: Tx, wanted: string) => {
  const item = findItem(db, wanted);
  if (!item?.inPantry) throw new KitchenError(`${wanted} isn’t in the pantry.`);
  return item;
};

const amountOf = (what: { count?: number; state?: State }): Amount | undefined => (what.count !== undefined ? { count: what.count } : what.state && { state: what.state });

const STATE_WORDS: Record<State, string> = { have: "Have", low: "Low", out: "Out" };
const amountText = ({ count, unit, state }: PantryItem) => (count === null ? STATE_WORDS[state] : `${formatAmount(count, "")} ${unit}`.trim());

/** The kitchen's tools. Each does its work in one go, or not at all. */
export function kitchenServer(db: Db, who: string) {
  const server = new McpServer({ name: "kitchen", title: config().kitchenName, version: "1.0.0" }, { instructions: INSTRUCTIONS });
  const answer = (result: unknown) => ({ content: [{ type: "text" as const, text: typeof result === "string" ? result : JSON.stringify(result) }] });
  /** Shows it in the app if that's open, as it happens. */
  const show = (title: string, lines: Activity["lines"], href?: string) => record(db, who, { title, lines, href });
  const pantryLine = (item: PantryItem) => ({ emoji: item.emoji, name: item.name, detail: PLACE_LABELS[item.place], amount: amountText(item) });
  const showDish = (title: string, id: number, parts: { ingredients?: unknown; steps?: unknown }) => {
    const dish = getDish(db, id)!;
    const ingredients = parts.ingredients ? dish.ingredients.map((i) => ({ emoji: i.stock.emoji, name: i.name, amount: formatAmount(i.quantity, i.unit), ...(i.note && { detail: i.note }) })) : [];
    const steps = parts.steps ? getSteps(db, id).map((s, n) => ({ name: s.text, step: n + 1 })) : [];
    const about = { name: dish.name, detail: [dish.course.charAt(0).toUpperCase() + dish.course.slice(1), formatMinutes(dish.minutes), `serves ${dish.servings}`, ...dish.tags.map((t) => t.name)].join(" · ") };
    show(title, [about, ...ingredients, ...steps], `/dish/${id}`);
  };
  const showShopping = (title: string, names: string[], detail?: string) => {
    const list = listShopping(db);
    show(title, names.map((n) => {
      const entry = list.find((s) => keyOf(s.name) === keyOf(n));
      return { emoji: findItem(db, n)?.emoji, name: entry?.name ?? n, detail: detail ?? entry?.section, ...(entry?.priceCents && { amount: dollars(entry.priceCents) }) };
    }), "/shopping");
  };
  const LOOK = { readOnlyHint: true, openWorldHint: false };
  const CHANGE = { readOnlyHint: false, destructiveHint: false, openWorldHint: false };
  const REMOVE = { readOnlyHint: false, destructiveHint: true, openWorldHint: false };

  server.registerTool("list_pantry", { title: "See the pantry", description: "Everything at home: where it is, how much is left and when to use it by.", inputSchema: { place: place.optional(), only_low_or_out: z.boolean().optional() }, annotations: LOOK }, (only) =>
    answer(listPantry(db).filter((i) => (!only.place || i.place === only.place) && (!only.only_low_or_out || i.state !== "have")).map((i) => ({ name: i.name, place: i.place, ...kept(i), ...(i.useBy && { use_by: i.useBy }), ...(i.note && { note: i.note }) }))),
  );

  server.registerTool(
    "add_to_pantry",
    {
      title: "Add to the pantry",
      description: "Add things that are at home, as many as you like at once. A count is added to what's already there. To correct an amount, use update_pantry_item.",
      inputSchema: { items: z.array(z.object({ name, count: count.optional(), state: state.optional(), place: place.optional(), use_by: useBy.optional() })).min(1).max(100) },
      annotations: CHANGE,
    },
    ({ items: added }) => {
      const names = db.transaction((tx) =>
        added.map((a) => {
          const known = knownFood(a.name);
          const before = findItem(tx, a.name);
          const isCounted = before?.inPantry ? before.count !== null : known?.counted;
          addItem(tx, { name: a.name, place: a.place ?? (before?.inPantry ? before.place : known?.place) ?? "shelf", amount: amountOf(a) ?? (isCounted ? { count: 1 } : { state: "have" }), useBy: a.use_by ?? null });
          const item = findItem(tx, a.name)!;
          tx.update(items).set({ toCheck: true }).where(eq(items.id, item.id)).run();
          return item.name;
        }),
      );
      const now = listPantry(db);
      const saved = [...new Set(names)].map((n) => now.find((i) => i.name === n)!);
      show("Add to pantry", saved.map(pantryLine), "/pantry");
      return answer({ added: saved.map((i) => ({ name: i.name, place: i.place, ...kept(i) })), note: "They can check and fix these at the top of the Pantry in the app." });
    },
  );

  server.registerTool(
    "update_pantry_item",
    { title: "Change something in the pantry", description: "Correct how much there is of something, or its name, place or use-by day. Only what you give changes. For \"we're out of eggs\", set the state to out.", inputSchema: { name, new_name: name.optional(), count: count.optional(), state: state.optional(), place: place.optional(), use_by: useBy.nullable().optional() }, annotations: { ...CHANGE, idempotentHint: true } },
    (change) => {
      const before = listPantry(db);
      const id = db.transaction((tx) => {
        const item = pantryItem(tx, change.name);
        const now: Amount = item.count !== null ? { count: item.count } : { state: item.state! };
        // Something counted that's out is none of them.
        const amount = item.count !== null && change.count === undefined && change.state === "out" ? { count: 0 } : (amountOf(change) ?? now);
        editItem(tx, item.id, { name: change.new_name ?? item.name, place: change.place ?? item.place, amount, useBy: change.use_by === undefined ? item.useBy : change.use_by });
        return item.id;
      });
      const item = listPantry(db).find((i) => i.id === id);
      const was = before.find((i) => i.id === id)!;
      const now = item && pantryLine(item);
      show("Change in the pantry", [now ? { ...now, detail: amountText(was) === now.amount ? now.detail : `${now.detail} · was ${amountText(was).toLowerCase()}` } : { emoji: was.emoji, name: was.name, detail: "All eaten", gone: true }], "/pantry");
      return answer(item ? { name: item.name, place: item.place, ...kept(item), use_by: item.useBy, note: item.note } : "That’s all eaten, so it’s gone from the pantry.");
    },
  );

  server.registerTool("remove_from_pantry", { title: "Remove from the pantry", description: "Take things off the pantry for good, such as ones added by mistake or no longer kept. For something that ran out, use update_pantry_item so it lands on Shopping.", inputSchema: { names: z.array(name).min(1).max(100) }, annotations: REMOVE }, ({ names }) => {
    const removed = db.transaction((tx) => names.map((n) => pantryItem(tx, n)).map((item) => (removeItem(tx, item.id), item)));
    show("Remove from pantry", removed.map(({ emoji, name }) => ({ emoji, name, gone: true })), "/pantry");
    return answer({ removed: removed.map((item) => item.name) });
  });

  server.registerTool("list_shopping", { title: "See the shopping list", description: "What to buy, in the order the store is walked, with why it's there. Skipped things aren't needed right now.", inputSchema: {}, annotations: LOOK }, () =>
    answer({ store: config().storeName, sections: listSections(db).map((s) => s.name), items: listShopping(db).map((s) => ({ name: s.name, section: s.section, status: s.status === "open" ? "to buy" : s.status === "checked" ? "in the cart" : "skipped", why: s.reason, ...(s.priceCents !== null && { price: s.priceCents / 100 }) })) }),
  );

  server.registerTool(
    "add_to_shopping",
    { title: "Add to the shopping list", description: "Add things to buy. The store section and price are remembered; leave them out unless you know them.", inputSchema: { items: z.array(z.object({ name, section: z.string().max(40).optional().describe("One of the sections in list_shopping"), price: z.number().min(0).max(9999).optional() })).min(1).max(100) }, annotations: CHANGE },
    ({ items: added }) => {
      db.transaction((tx) => {
        for (const a of added) {
          const sections = listSections(tx);
          const section = a.section === undefined ? undefined : sections.find((s) => keyOf(s.name) === keyOf(a.section!));
          if (a.section !== undefined && !section) throw new KitchenError(`There’s no section called ${a.section}. The sections are: ${sections.map((s) => s.name).join(", ")}.`);
          addByHand(tx, a.name, { sectionId: section?.id, priceCents: a.price === undefined ? undefined : Math.round(a.price * 100) });
        }
      });
      showShopping("Add to Shopping", added.map((a) => a.name));
      return answer({ to_buy: listShopping(db).filter((s) => s.status === "open").map((s) => s.name) });
    },
  );

  server.registerTool("shop_for_dish", { title: "Shop for a dish", description: "Put everything a dish is missing on the shopping list.", inputSchema: { dish: dishName, servings: z.int().min(1).max(99).optional() }, annotations: CHANGE }, ({ dish, servings }) => {
    const { names, title } = db.transaction((tx) => {
      const found = getDish(tx, findDish(tx, dish).id, servings)!;
      const missing = notOnList(tx, found);
      shopFor(tx, found);
      return { names: missing, title: found.name };
    });
    if (names.length) showShopping(`Shop for ${title.charAt(0).toLowerCase()}${title.slice(1)}`, names);
    return answer({ to_buy: listShopping(db).filter((s) => s.status === "open").map((s) => s.name) });
  });

  server.registerTool(
    "change_shopping",
    {
      title: "Change the shopping list",
      description: "bought: it's in the cart, and goes in the pantry. not_bought: undo that. skip: not on this trip. unskip: needed after all. take_off: off the list until it runs low again. never_add: off the list, and never added on its own again.",
      inputSchema: { names: z.array(name).min(1).max(100), change: z.enum(["bought", "not_bought", "skip", "unskip", "take_off", "never_add"]) },
      annotations: CHANGE,
    },
    ({ names, change }) => {
      const list = listShopping(db);
      const ids = names.map((n) => {
        const entry = list.find((s) => keyOf(s.name) === keyOf(n));
        if (!entry) throw new KitchenError(`${n} isn’t on the list.`);
        return entry.itemId;
      });
      const work = { bought: checkOff, not_bought: uncheck, skip: (d: Db, id: number) => setSkipped(d, id, true), unskip: (d: Db, id: number) => setSkipped(d, id, false), take_off: takeOff, never_add: removeForGood }[change];
      for (const id of ids) work(db, id);
      const said = { bought: "In the cart, and in the pantry", not_bought: "Back on the list", skip: "Skipped for now", unskip: "Needed after all", take_off: "Off the list", never_add: "Off the list for good" }[change];
      showShopping("Change on Shopping", ids.map((id) => list.find((s) => s.itemId === id)!.name), said);
      return answer({ to_buy: listShopping(db).filter((s) => s.status === "open").map((s) => s.name) });
    },
  );

  server.registerTool("list_dishes", { title: "See the menu", description: "The dishes they cook, with what's missing for each. Good for \"what can I make tonight?\".", inputSchema: { course: z.enum(COURSES).optional(), tag: z.string().max(30).optional(), can_cook_now: z.boolean().optional() }, annotations: LOOK }, (only) => {
    const found = COURSES.filter((c) => !only.course || c === only.course).flatMap((c) => listCourse(db, c)).map(summary);
    return answer({ tags: listTags(db).map((t) => t.name), dishes: found.filter((d) => (!only.tag || d.tags.some((t) => keyOf(t) === keyOf(only.tag!))) && (!only.can_cook_now || d.can_cook_now)) });
  });

  server.registerTool("get_dish", { title: "Read a recipe", description: "A dish's ingredients, whether they're at home, and its steps.", inputSchema: { dish: dishName, servings: z.int().min(1).max(99).optional().describe("Resize the recipe to this many") }, annotations: LOOK }, ({ dish: wanted, servings }) => {
    const dish = getDish(db, findDish(db, wanted).id, servings)!;
    return answer({
      ...summary(dish), description: dish.description, servings: servings ?? dish.servings,
      ingredients: dish.ingredients.map((i) => ({ name: i.name, amount: formatAmount(i.quantity, i.unit, dish.scale), ...(i.note && { note: i.note }), ...(i.group && { group: i.group }), ...(i.optional && { optional: true }), at_home: i.enough, ...(i.swaps.length && { or_use: i.swaps.map((s) => s.name) }) })),
      steps: getSteps(db, dish.id).map((s) => s.text),
    });
  });

  const recipe = {
    name: dishName.optional(),
    description: z.string().max(300).optional().describe("One short line for the menu"),
    course: z.enum(COURSES).optional(),
    minutes: z.int().min(1).max(10_000).optional().describe("From start to finish"),
    servings: z.int().min(1).max(99).optional(),
    ingredients: z.array(z.object({
      name: name.describe("Just the ingredient, such as \"Shrimp\""),
      amount: z.string().max(60).optional().describe("Such as \"300 g\", \"1½ tsp\" or \"to taste\""),
      note: z.string().max(200).optional().describe("How it's prepared, such as \"peeled\""),
      group: z.string().min(1).max(60).optional().describe("A part of the recipe, such as \"Sauce\""),
      optional: z.boolean().optional(),
      or_use: z.array(z.string().max(200)).max(5).optional().describe("What can stand in for it. Join several with +, such as \"milk + ½ lemon\""),
    })).max(100).optional().describe("All of them, in order"),
    steps: z.array(z.string().trim().min(1).max(2000)).max(100).optional().describe("All of them, in order. Write times out, such as \"simmer for 10 minutes\", to get a timer while cooking"),
    tags: z.array(z.string().trim().min(1).max(30)).max(20).optional().describe("All the dish's tags. New ones are made"),
    rating: z.int().min(1).max(5).optional(),
  };
  type Recipe = z.infer<z.ZodObject<typeof recipe>>;

  function draftFrom(before: Draft, given: Recipe): Draft {
    const ingredients = given.ingredients?.map((i, n): DraftIngredient => ({ key: `new-${n}`, name: i.name, amount: i.amount ? tidyAmount(i.amount) : "", note: i.note ?? "", group: i.group ?? null, optional: i.optional ?? false, swaps: i.or_use ?? [] }));
    // A step that stays the same keeps its timer. With new ingredients, what it uses is read again.
    const steps = given.steps?.map((text, n) => before.steps.find((s) => s.text === text && !ingredients) ?? { key: `new-step-${n}`, text });
    const { name: title = before.name, description = before.description, course = before.course, minutes = before.minutes, servings = before.servings } = given;
    return { ...before, name: title, description, course, minutes, servings, ingredients: ingredients ?? before.ingredients, steps: steps ?? (ingredients ? before.steps.map(({ key, text }) => ({ key, text })) : before.steps) };
  }

  function finishSaving(tx: Tx, id: number, { tags, rating }: Recipe) {
    if (tags) {
      const wanted = new Set(tags.map((t) => addTag(tx, t).id));
      for (const t of listTags(tx)) tagDish(tx, id, t.id, wanted.has(t.id));
    }
    if (rating) tx.update(dishes).set({ rating }).where(eq(dishes.id, id)).run();
  }

  server.registerTool("add_dish", { title: "Add a dish", description: "Save a new recipe to the menu. Give the whole recipe. If they send a link or a photo, read it yourself and pass on what it says.", inputSchema: { ...recipe, name: dishName, course: z.enum(COURSES), ingredients: recipe.ingredients.unwrap().min(1), steps: recipe.steps.unwrap().min(1) }, annotations: CHANGE }, (given) => {
    const id = db.transaction((tx) => {
      const same = tx.select().from(dishes).all().find((d) => keyOf(d.name) === keyOf(given.name));
      if (same) throw new KitchenError(`There’s already a dish called ${same.name}. Use change_dish, or pick another name.`);
      const saved = saveRecipe(tx, checkDraft(draftFrom(emptyDraft(), given)));
      finishSaving(tx, saved, given);
      return saved;
    });
    showDish("New dish", id, given);
    return answer({ saved: summary(getDish(db, id)!) });
  });

  server.registerTool("change_dish", { title: "Change a dish", description: "Change a recipe. Only what you give changes, but a list of ingredients, steps or tags replaces the whole list, so read it with get_dish first.", inputSchema: { dish: dishName.describe("Its name now"), ...recipe }, annotations: { ...REMOVE, idempotentHint: true } }, ({ dish, ...given }) => {
    const id = db.transaction((tx) => {
      const found = findDish(tx, dish);
      saveRecipe(tx, checkDraft(draftFrom(getDraft(tx, found.id)!, given)), found.id);
      finishSaving(tx, found.id, given);
      return found.id;
    });
    showDish("Change a dish", id, given);
    return answer({ saved: summary(getDish(db, id)!) });
  });

  server.registerTool("delete_dish", { title: "Delete a dish", description: "Take a dish off the menu for good. It can't be undone.", inputSchema: { dish: dishName }, annotations: REMOVE }, ({ dish }) => {
    const deleted = db.transaction((tx) => {
      const found = findDish(tx, dish);
      deleteRecipe(tx, found.id);
      return found.name;
    });
    show("Delete a dish", [{ name: deleted, gone: true }], "/menu");
    return answer({ deleted });
  });

  server.registerTool(
    "cooked_dish",
    {
      title: "Mark a dish as cooked",
      description: "They cooked it, so take what it used out of the pantry. Counted things come off by themselves. For the rest, say what ran out or low, if they mention it.",
      inputSchema: { dish: dishName, servings: z.int().min(1).max(99).optional().describe("How many they made, if not the usual"), ran_out: z.array(name).max(50).optional(), ran_low: z.array(name).max(50).optional(), rating: z.int().min(1).max(5).optional(), leftover_servings: z.int().min(0).max(99).optional() },
      annotations: CHANGE,
    },
    ({ dish: wanted, servings, ran_out = [], ran_low = [], rating, leftover_servings }) => {
      const { id } = findDish(db, wanted);
      const dish = getDish(db, id, servings)!;
      const { used } = whatYouUsed(db, dish);
      const states: Record<number, State> = {};
      for (const [names, to] of [[ran_low, "low"], [ran_out, "out"]] as const) {
        for (const n of names) {
          const line = used.find((u) => keyOf(u.name) === keyOf(n));
          if (!line) throw new KitchenError(`${dish.name} doesn’t use ${n}. Change it with update_pantry_item instead.`);
          states[line.itemId] = to;
        }
      }
      finishCooking(db, id, servings ?? dish.servings, { states, rating, leftovers: leftover_servings });
      const ids = new Set(used.map((u) => u.itemId));
      const left = listPantry(db).filter((i) => ids.has(i.id)).map(pantryLine);
      show(`Cooked ${dish.name.charAt(0).toLowerCase()}${dish.name.slice(1)}`, [...left, ...(leftover_servings ? [{ emoji: "🍲", name: "Leftovers", detail: "Fridge", amount: String(leftover_servings) }] : [])], "/pantry");
      return answer({ cooked: dish.name, now: listPantry(db).filter((i) => ids.has(i.id)).map((i) => ({ name: i.name, ...kept(i), ...(i.note && { note: i.note }) })), ...(leftover_servings && { leftovers: `${leftover_servings} in the fridge` }), today: dayOf(new Date()) });
    },
  );

  return server;
}

/** An amount written the way the app writes it: "300 grams" is "300 g". */
function tidyAmount(text: string) {
  const { quantity, unit } = parseAmount(text);
  return writeAmount(quantity, unit);
}
