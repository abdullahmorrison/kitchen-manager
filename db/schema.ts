import { sql } from "drizzle-orm";
import { check, integer, primaryKey, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const COURSES = ["breakfast", "lunch", "dinner", "dessert", "treats"] as const;
export const PLACES = ["fridge", "freezer", "counter", "shelf", "spices"] as const;
export const STATES = ["have", "low", "out"] as const;
/** "Off" is taken off the list until the next time it runs low. */
export const SHOPPING_STATUSES = ["open", "checked", "skipped", "off"] as const;

export type Course = (typeof COURSES)[number];
export type Place = (typeof PLACES)[number];
export type State = (typeof STATES)[number];

/** Choices made in Settings. One that was never changed isn't here (lib/settings.ts). */
export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

/** Parts of the store, in the order they're walked. */
export const storeSections = sqliteTable("store_sections", {
  id: integer("id").primaryKey(),
  name: text("name").notNull().unique(),
  position: integer("position").notNull(),
});

/** Something kept at home. A counted item has a count and no state; everything else has a state and no count. */
export const items = sqliteTable(
  "items",
  {
    id: integer("id").primaryKey(),
    name: text("name").notNull().unique(),
    /** Off for something only a recipe or the Shopping list mentions. It's then kept as out. */
    inPantry: integer("in_pantry", { mode: "boolean" }).notNull().default(true),
    emoji: text("emoji").notNull().default(""),
    place: text("place", { enum: PLACES }).notNull(),
    count: real("count"),
    /** What the count is of, such as "eggs". */
    unit: text("unit").notNull().default(""),
    /** How many a shopping trip brings home. */
    restockCount: real("restock_count"),
    state: text("state", { enum: STATES }),
    useBy: text("use_by"), // YYYY-MM-DD
    sectionId: integer("section_id").references(() => storeSections.id, { onDelete: "set null" }),
    priceCents: integer("price_cents"),
    /** Added by an assistant and not looked at yet. */
    toCheck: integer("to_check", { mode: "boolean" }).notNull().default(false),
    /** Cooked here rather than bought. It's gone from the pantry once it's eaten. */
    leftover: integer("leftover", { mode: "boolean" }).notNull().default(false),
    /** Off once it's been removed from Shopping for good. */
    autoAdd: integer("auto_add", { mode: "boolean" }).notNull().default(true),
  },
  (t) => [check("counted_or_state", sql`(${t.count} IS NULL) <> (${t.state} IS NULL)`), check("count_not_negative", sql`${t.count} >= 0`)],
);

export const dishes = sqliteTable(
  "dishes",
  {
    id: integer("id").primaryKey(),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    course: text("course", { enum: COURSES }).notNull(),
    minutes: integer("minutes").notNull(),
    servings: integer("servings").notNull(),
    /** A file name in the photos folder. */
    photo: text("photo"),
    rating: integer("rating"),
  },
  (t) => [check("rating_1_to_5", sql`${t.rating} BETWEEN 1 AND 5`), check("servings_positive", sql`${t.servings} > 0`)],
);

export const ingredients = sqliteTable("ingredients", {
  id: integer("id").primaryKey(),
  dishId: integer("dish_id").notNull().references(() => dishes.id, { onDelete: "cascade" }),
  itemId: integer("item_id").notNull().references(() => items.id),
  position: integer("position").notNull(),
  /** With no quantity, the unit is the whole amount: "to taste". */
  quantity: real("quantity"),
  unit: text("unit").notNull().default(""),
  /** How many of a counted item this takes. */
  takes: real("takes"),
  /** How it's prepared, or anything else worth knowing: "melted". */
  note: text("note"),
  /** A part of the recipe, such as "Spice mix". */
  group: text("group"),
  optional: integer("optional", { mode: "boolean" }).notNull().default(false),
});

/** Something to use in place of an ingredient. It can take several items: milk and lemon for buttermilk. */
export const swaps = sqliteTable("swaps", {
  id: integer("id").primaryKey(),
  ingredientId: integer("ingredient_id").notNull().references(() => ingredients.id, { onDelete: "cascade" }),
});

export const swapItems = sqliteTable(
  "swap_items",
  {
    swapId: integer("swap_id").notNull().references(() => swaps.id, { onDelete: "cascade" }),
    itemId: integer("item_id").notNull().references(() => items.id),
    takes: real("takes"),
  },
  (t) => [primaryKey({ columns: [t.swapId, t.itemId] })],
);

export const steps = sqliteTable(
  "steps",
  {
    id: integer("id").primaryKey(),
    dishId: integer("dish_id").notNull().references(() => dishes.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    text: text("text").notNull(),
    timerLabel: text("timer_label"),
    timerSeconds: integer("timer_seconds"),
  },
  (t) => [uniqueIndex("step_order").on(t.dishId, t.position)],
);

export const stepIngredients = sqliteTable(
  "step_ingredients",
  {
    stepId: integer("step_id").notNull().references(() => steps.id, { onDelete: "cascade" }),
    ingredientId: integer("ingredient_id").notNull().references(() => ingredients.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.stepId, t.ingredientId] })],
);

/** Labels to find dishes by, such as "Quick". */
export const tags = sqliteTable("tags", {
  id: integer("id").primaryKey(),
  name: text("name").notNull().unique(),
});

export const dishTags = sqliteTable(
  "dish_tags",
  {
    dishId: integer("dish_id").notNull().references(() => dishes.id, { onDelete: "cascade" }),
    tagId: integer("tag_id").notNull().references(() => tags.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.dishId, t.tagId] })],
);

/** The Shopping list. Items land here on their own when they're low or out (lib/shopping.ts). */
export const shopping = sqliteTable("shopping", {
  itemId: integer("item_id").primaryKey().references(() => items.id, { onDelete: "cascade" }),
  status: text("status", { enum: SHOPPING_STATUSES }).notNull().default("open"),
  reason: text("reason").notNull(),
  /** Asked for by hand, so it stays until it's bought or taken off, whatever the pantry says. */
  byHand: integer("by_hand", { mode: "boolean" }).notNull().default(false),
  /** What the item was before it was checked off, to put back if that's undone. */
  previousCount: real("previous_count"),
  previousState: text("previous_state", { enum: STATES }),
  previousUseBy: text("previous_use_by"),
  previousInPantry: integer("previous_in_pantry", { mode: "boolean" }),
  checkedOn: text("checked_on"), // YYYY-MM-DD
});

/** Assistants that may use the kitchen (lib/assistant/auth.ts). Only hashes of their keys are kept. Times are in milliseconds. */
export const assistants = sqliteTable("assistants", {
  id: integer("id").primaryKey(),
  name: text("name").notNull(),
  accessHash: text("access_hash").notNull().unique(),
  accessUntil: integer("access_until").notNull(),
  refreshHash: text("refresh_hash").notNull().unique(),
  refreshUntil: integer("refresh_until").notNull(),
  usedAt: integer("used_at").notNull(),
});

/** Codes that are used once while connecting an assistant: the one typed from Settings, and the one its app trades for keys. */
export const connectCodes = sqliteTable("connect_codes", {
  hash: text("hash").primaryKey(),
  kind: text("kind", { enum: ["typed", "app"] }).notNull(),
  until: integer("until").notNull(),
  wrongTries: integer("wrong_tries").notNull().default(0),
  /** For an app's code, what it has to match. */
  redirectUri: text("redirect_uri"),
  challenge: text("challenge"),
});

/** What assistants did lately, so an open app can show it as it happens (lib/activity.ts). */
export const activity = sqliteTable("activity", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  who: text("who").notNull(),
  what: text("what", { mode: "json" }).$type<Activity>().notNull(),
  at: integer("at").notNull(),
});

/** Something an assistant did, ready to show. */
export type Activity = {
  title: string;
  /** Where to see it in the app. */
  href?: string;
  lines: { name: string; emoji?: string; detail?: string; amount?: string; step?: number; gone?: boolean }[];
};

/** What a scanned product was called here, so the next scan needs no looking up. */
export const barcodes = sqliteTable("barcodes", {
  code: text("code").primaryKey(),
  name: text("name").notNull(),
  place: text("place", { enum: PLACES }).notNull(),
});
