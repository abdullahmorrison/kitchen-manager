import { tidyName } from "./names";
import { readUnit } from "./units";

export type Line = { quantity: number | null; unit: string; name: string; note: string | null; optional: boolean };

const SIGNS: Record<string, number> = { "¼": 0.25, "½": 0.5, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3, "⅛": 0.125, "⅜": 0.375, "⅝": 0.625, "⅞": 0.875, "⅕": 0.2 };
const WORDS: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, dozen: 12, half: 0.5, couple: 2, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, hundred: 100 };
// Amounts that aren't numbers, kept in words.
const VAGUE = /^(a (?:small |large |big |good )?(?:handful|pinch|dash|splash|drizzle|squeeze|bunch|little|bit)|some|to taste|as needed)\b/i;

/** Read a number from the start of some text: "1 1/2", "2½", "a dozen", "2-3" (the larger). */
export function readNumber(text: string): { value: number; rest: string } | undefined {
  let rest = text.trim();
  let value: number | undefined;
  const digits = /^(\d+)\s*\/\s*(\d+)|^(\d+(?:[.,]\d+)?)?\s*([¼½¾⅓⅔⅛⅜⅝⅞⅕])|^(\d+)\s+(\d+)\s*\/\s*(\d+)|^(\d+(?:[.,]\d+)?)/;
  // A whole number and a fraction comes first, or "1 1/2" would read as 1.
  const mixed = /^(\d+)\s+(?:and\s+|&\s*)?(\d+)\s*\/\s*(\d+)/i.exec(rest);
  const m = mixed ?? digits.exec(rest);
  if (mixed) value = Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3]);
  else if (m?.[1]) value = Number(m[1]) / Number(m[2]);
  else if (m?.[4]) value = Number((m[3] ?? "0").replace(",", ".")) + SIGNS[m[4]];
  else if (m?.[8]) value = Number(m[8].replace(",", "."));
  if (value !== undefined && Number.isFinite(value)) {
    rest = rest.slice(m![0].length);
    const range = /^\s*(?:-|–|to\b|or\b)\s*(?=[\d¼½¾⅓⅔])/.exec(rest);
    const upper = range && readNumber(rest.slice(range[0].length));
    return upper ? upper : { value, rest: rest.trimStart() };
  }
  // Spelled out: "a dozen", "half a", "two hundred".
  const words = rest.split(/\s+/);
  let used = 0;
  while (used < words.length && WORDS[words[used].toLowerCase()] !== undefined) {
    const next = WORDS[words[used].toLowerCase()];
    if (value === undefined) value = next;
    else if (next === 1) value *= 1; // "half a"
    else value = next >= 12 && value < next ? value * next : value + next;
    used++;
  }
  return value === undefined ? undefined : { value, rest: words.slice(used).join(" ") };
}

// How something is cut or how big it is. That goes in the note, so "2 large eggs" are still the eggs in the pantry.
const PREPARED = /^((?:(?:extra[- ]large|large|medium|small|(?:finely|freshly|roughly|thinly|coarsely|lightly|firmly)|chopped|minced|grated|shredded|sliced|diced|packed|melted|softened|mashed|peeled|ripe),?\s+)+)(?!or\b|and\b|to\b|-)(?=\S)/i;
const CANNED = new Set(["can", "tin", "jar"]);

/** Without the spaces and punctuation left at either end when something is taken out. */
const trimEnds = (text: string) => text.replace(/\s+([,.;:])/g, "$1").replace(/^[\s,;:.–-]+|[\s,;:–-]+$/g, "");

/** Read an amount on its own: "200 g", "½ tsp", "a handful". */
export function parseAmount(text: string): { quantity: number | null; unit: string } {
  const clean = text.trim().replace(/\s+/g, " ");
  if (VAGUE.test(clean)) return { quantity: null, unit: clean };
  const number = readNumber(clean);
  if (!number) return { quantity: null, unit: clean };
  const attached = number.rest.trim();
  return { quantity: number.value, unit: readUnit(attached) ?? attached };
}

/** Read a line of a recipe: "300 g shrimp, peeled (optional)". */
export function parseLine(text: string): Line {
  let rest = text.replace(/\s+/g, " ").trim().replace(/^[-•*]\s*/, "");
  const optional = /\boptional\b/i.test(rest);
  if (optional) rest = rest.replace(/[(,]?\s*\boptional\b\s*\)?/i, "").trim();
  const notes: string[] = [];
  // From the inside out, as some sites put brackets in brackets.
  while (/\([^()]*\)/.test(rest)) {
    rest = rest.replace(/\(([^()]*)\)/g, (_, inside: string) => {
      if (trimEnds(inside)) notes.push(trimEnds(inside));
      return " ";
    });
  }
  rest = rest.replace(/[()]/g, " ").replace(/\s+/g, " ").replace(/^[\s:,–-]+/, "").trim();

  let quantity: number | null = null;
  let unit = "";
  const vague = VAGUE.exec(rest);
  const number = vague ? undefined : readNumber(rest);
  if (vague) {
    unit = vague[0].toLowerCase();
    rest = rest.slice(vague[0].length);
  } else if (number) {
    quantity = number.value;
    rest = number.rest;
    const words = rest.split(" ");
    const pair = readUnit(words.slice(0, 2).join(" "));
    const single = readUnit(words[0] ?? "");
    // "Slices" alone is the thing itself, not a unit of nothing.
    if (pair && words.length > 2) [unit, rest] = [pair, words.slice(2).join(" ")];
    else if (single && words.length > 1) [unit, rest] = [single, words.slice(1).join(" ")];
  }
  // The same amount again in other units: "500 g / 1 lb prawns".
  const again = quantity === null ? null : /^\s*\/\s*/.exec(rest);
  const other = again && readNumber(rest.slice(again[0].length));
  if (other) {
    const attached = /^([a-z]+)\b\.?\s*(.*)$/i.exec(other.rest);
    rest = attached && readUnit(attached[1]) ? attached[2] : other.rest;
  }
  rest = rest.trim().replace(/^of\s+/i, "").replace(/^the\s+/i, "");

  const taste = /,?\s*\b(to taste|as needed|for serving|to serve)\b/i.exec(rest);
  if (taste) {
    if (quantity === null && !unit) unit = taste[1].toLowerCase();
    else notes.push(taste[1].toLowerCase());
    rest = rest.replace(taste[0], "");
  }
  const comma = rest.indexOf(",");
  if (comma > 0) {
    notes.unshift(trimEnds(rest.slice(comma + 1)));
    rest = rest.slice(0, comma);
  }
  const prepared = CANNED.has(unit) ? null : PREPARED.exec(rest);
  if (prepared) {
    notes.unshift(trimEnds(prepared[1]).toLowerCase());
    rest = rest.slice(prepared[0].length);
  }
  return { quantity, unit, name: tidyName(trimEnds(rest)), note: notes.filter(Boolean).join(", ") || null, optional };
}
