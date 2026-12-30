// Every way a unit is written, under the way it's kept. Words that have a plural are kept as one of them.
const UNITS: Record<string, string> = {
  g: "gram, grams, gr", kg: "kilogram, kilograms, kilo, kilos", ml: "milliliter, milliliters, millilitre, millilitres", l: "liter, liters, litre, litres",
  tsp: "teaspoon, teaspoons, tsps", tbsp: "tablespoon, tablespoons, tbsps, tbs", oz: "ounce, ounces", lb: "pound, pounds, lbs", "fl oz": "fluid ounce, fluid ounces", qt: "quart, quarts", pt: "pint, pints",
};
const COUNTED = ["cup", "clove", "can", "tin", "jar", "slice", "fillet", "piece", "bunch", "head", "stick", "sprig", "stalk", "pinch", "dash", "handful", "package", "packet", "bottle", "bag", "box", "block", "scoop", "sheet", "strip", "ear", "leaf"];

const plural = (word: string) => (word === "leaf" ? "leaves" : /(ch|sh|x|s)$/.test(word) ? `${word}es` : `${word}s`);

const SPELLINGS = new Map([
  ...Object.entries(UNITS).flatMap(([unit, others]) => [unit, ...others.split(", ")].map((s) => [s, unit] as const)),
  ...COUNTED.flatMap((unit) => [[unit, unit], [plural(unit), unit]] as const),
]);
const WORDS = new Set(COUNTED);

/** The unit a word stands for, if it's one: "grams" is "g", "cloves" is "clove". */
export const readUnit = (word: string) => SPELLINGS.get(word.toLowerCase().replace(/\.$/, ""));

/** The unit as it's written after a number: "1 clove", "4 cloves". */
export function unitWord(unit: string, quantity: number) {
  const one = readUnit(unit);
  if (!one || !WORDS.has(one)) return unit;
  return quantity > 1 ? plural(one) : one;
}

// These count whole things from the pantry. "2 cans" is two of an item kept in cans, but "2 cloves" isn't two heads of garlic.
const WHOLE = new Set(["", "can", "tin", "jar", "fillet", "bottle", "package", "packet", "bag", "box", "block"]);

/** How many of a counted item an amount takes, if it's an amount that counts them. */
export const takesOf = (quantity: number | null, unit: string) => (quantity !== null && WHOLE.has(readUnit(unit) ?? unit) ? quantity : null);
