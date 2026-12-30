import type { Course } from "@/db/schema";
import { draftIngredient, emptyDraft, type Draft } from "./draft";

type Json = Record<string, unknown>;

const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", deg: "°", frac12: "½", frac14: "¼", frac34: "¾", ndash: "–", mdash: "–", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", eacute: "é", egrave: "è", ntilde: "ñ", ccedil: "ç", hellip: "…" };

/** Plain text from a bit of HTML. Sites often encode it twice. */
export function plain(html: unknown): string {
  if (typeof html !== "string") return "";
  const decode = (s: string) =>
    s.replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (all, dec, hex, name) => {
      const code = dec ? Number(dec) : hex ? parseInt(hex, 16) : undefined;
      if (code === undefined) return NAMED[name] ?? all;
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : "";
    });
  return decode(decode(html)).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").replace(/ (?=[.,;:!?])/g, "").trim();
}

const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : value === undefined || value === null ? [] : [value]);
const isObject = (value: unknown): value is Json => typeof value === "object" && value !== null && !Array.isArray(value);
const isA = (value: Json, type: string) => list(value["@type"]).some((t) => t === type || t === `http://schema.org/${type}` || t === `https://schema.org/${type}`);

/** The first recipe anywhere in some structured data. */
function findRecipe(value: unknown, depth = 0): Json | undefined {
  if (depth > 6) return undefined;
  if (Array.isArray(value)) {
    for (const v of value) {
      const found = findRecipe(v, depth + 1);
      if (found) return found;
    }
    return undefined;
  }
  if (!isObject(value)) return undefined;
  if (isA(value, "Recipe") && value.recipeIngredient) return value;
  return findRecipe(value["@graph"], depth + 1) ?? findRecipe(value.mainEntity, depth + 1) ?? findRecipe(value.mainEntityOfPage, depth + 1);
}

/** "PT1H10M" in minutes. */
export function readDuration(value: unknown) {
  const m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+(?:\.\d+)?)M)?(?:\d+(?:\.\d+)?S)?)?$/.exec(typeof value === "string" ? value.trim() : "");
  return m ? Math.round(Number(m[1] ?? 0) * 1440 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0)) : 0;
}

/** Steps from text, a list of them, or sections of lists. */
function readSteps(value: unknown): string[] {
  return list(value).flatMap((step) => {
    if (typeof step === "string") {
      const lines = step.split(/\r?\n|<\/(?:p|li)>|<br\s*\/?>/i).map(plain).filter(Boolean);
      return lines;
    }
    if (!isObject(step)) return [];
    if (step.itemListElement && !step.text) return readSteps(step.itemListElement);
    return [plain(step.text ?? step.name)].filter(Boolean);
  });
}

const COURSE_WORDS: [Course, RegExp][] = [["breakfast", /breakfast|brunch|pancake|granola/i], ["dessert", /dessert|\b(cup)?cakes?\b|\bpies?\b|pudding|cookie|brownie/i], ["treats", /snack|treat|appetizer|candy/i], ["lunch", /lunch|sandwich|salad|soup/i], ["dinner", /dinner|supper|main|entr[eé]e/i]];

/** The first sentence, if it's short enough for the menu. */
function shortLine(text: string) {
  const sentence = /^.*?[.!?](?=\s|$)/.exec(text)?.[0] ?? text;
  // Some are about the page, not the dish.
  return sentence.length <= 110 && !/\b(video|recipe|click|post)\b/i.test(sentence) ? sentence : "";
}

/** The recipe in a web page, read from the structured data that recipe sites publish for search engines. */
export function readRecipePage(html: string): Draft | undefined {
  let recipe: Json | undefined;
  for (const [, , json] of html.matchAll(/<script\b[^>]*type\s*=\s*(["']?)application\/ld\+json\1[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      // Some sites leave raw line breaks inside their strings.
      recipe = findRecipe(JSON.parse(json.trim().replace(/^<!--|-->$/g, "").replace(/[\u0000-\u001f]+/g, " ")));
    } catch {
      continue;
    }
    if (recipe) break;
  }
  if (!recipe) return undefined;
  const lines = list(recipe.recipeIngredient).map(plain).filter(Boolean);
  if (!lines.length) return undefined;

  const minutes = readDuration(recipe.totalTime) || readDuration(recipe.prepTime) + readDuration(recipe.cookTime);
  const servings = Number(/\d+/.exec(list(recipe.recipeYield).map(String).join(" "))?.[0]);
  const about = [...list(recipe.recipeCategory), ...list(recipe.keywords), recipe.name].map(plain).join(" ");
  const clip = (text: string, most: number) => (text.length <= most ? text : text.slice(0, most));
  return {
    ...emptyDraft(),
    name: clip(plain(recipe.name), 120),
    description: shortLine(plain(recipe.description)),
    course: COURSE_WORDS.find(([, words]) => words.test(about))?.[0] ?? "dinner",
    minutes: Math.min(minutes || emptyDraft().minutes, 10_000),
    servings: servings >= 1 && servings <= 99 ? servings : emptyDraft().servings,
    ingredients: lines.slice(0, 100).map((line, i) => draftIngredient(line, `line-${i}`)).filter((i) => i.name).map((i) => ({ ...i, name: clip(i.name, 80), amount: clip(i.amount, 60), note: clip(i.note, 200) })),
    steps: readSteps(recipe.recipeInstructions).slice(0, 100).map((text, i) => ({ key: `page-step-${i}`, text: clip(text, 2000) })),
  };
}
