import type { Course } from "@/db/schema";
import { parseLine } from "./ingredient-line";
import { keyOf } from "./names";
import { unitWord } from "./units";

export type DraftIngredient = {
  /** Tells ingredients apart while they're being edited. */
  key: string;
  name: string;
  /** As it's typed: "200 g", "a handful". */
  amount: string;
  note: string;
  group: string | null;
  optional: boolean;
  /** Each is what to use instead: "milk + ½ lemon". */
  swaps: string[];
};

export type DraftStep = {
  key: string;
  text: string;
  /** Set for a step that hasn't been changed. Otherwise they're read from the text. */
  known?: { timer?: { label: string; seconds: number }; uses: string[] };
};

/** A recipe while it's being written. */
export type Draft = {
  name: string;
  description: string;
  course: Course | null;
  minutes: number;
  servings: number;
  photo: string | null;
  ingredients: DraftIngredient[];
  steps: DraftStep[];
};

export const emptyDraft = (): Draft => ({ name: "", description: "", course: null, minutes: 30, servings: 2, photo: null, ingredients: [], steps: [] });

/** An amount to edit. Unlike on a dish page nothing is rounded, so saving it again changes nothing. */
export function writeAmount(quantity: number | null, unit: string) {
  if (quantity === null) return unit;
  const signs: [number, string][] = [[0.25, "¼"], [1 / 3, "⅓"], [0.5, "½"], [2 / 3, "⅔"], [0.75, "¾"]];
  const whole = Math.floor(quantity);
  const sign = signs.find(([value]) => Math.abs(value - (quantity - whole)) < 0.001)?.[1];
  const number = sign ? `${whole || ""}${sign}` : String(Math.round(quantity * 1000) / 1000);
  return unit ? `${number} ${unitWord(unit, quantity)}` : number;
}

/** A line of a recipe as a draft ingredient. */
export function draftIngredient(text: string, key: string, group: string | null = null): DraftIngredient {
  const { quantity, unit, name, note, optional } = parseLine(text);
  return { key, name, amount: writeAmount(quantity, unit), note: note ?? "", group, optional, swaps: [] };
}

const VAGUE_WORDS = new Set(["and", "or", "fresh", "dried", "ground", "large", "small", "ripe", "red", "green", "black", "white", "powder", "oil", "sauce", "whole", "extra", "virgin", "unsalted", "salted", "all", "purpose"]);

/** The ingredients a step mentions: by name, or by a word only they have, like "chicken" for chicken thighs. */
export function mentioned(text: string, list: { key: string; name: string }[]) {
  const said = ` ${keyOf(text)} `;
  const words = list.map(({ name }) => keyOf(name).split(" ").filter((w) => w.length > 2 && !VAGUE_WORDS.has(w)));
  return list.filter(({ name }, i) => said.includes(` ${keyOf(name)} `) || words[i].some((w) => said.includes(` ${w} `) && words.every((others, j) => j === i || !others.includes(w)))).map(({ key }) => key);
}

const STAPLES = new Set(["salt", "pepper", "salt and pepper", "black pepper", "water", "olive oil", "oil", "vegetable oil", "sugar", "flour", "baking soda", "baking powder"].map(keyOf));

/** A plain line for the menu, from what's in the dish. */
export function suggestDescription(list: { name: string; optional: boolean }[]) {
  const telling = list.filter((i) => !i.optional && !STAPLES.has(keyOf(i.name))).slice(0, 4).map((i) => i.name.toLowerCase());
  if (telling.length < 2) return "";
  return `With ${telling.slice(0, -1).join(", ")} and ${telling.at(-1)}.`;
}
