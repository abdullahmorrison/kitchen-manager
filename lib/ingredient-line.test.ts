import { expect, it } from "vitest";
import { parseAmount, parseLine, readNumber } from "./ingredient-line";

const read = (text: string) => {
  const { quantity, unit, name, note, optional } = parseLine(text);
  return [quantity, unit, name, note, ...(optional ? ["optional"] : [])];
};

it("reads the lines recipes are made of", () => {
  expect(read("200 grams spaghetti")).toEqual([200, "g", "Spaghetti", null]);
  expect(read("300g shrimp, peeled")).toEqual([300, "g", "Shrimp", "peeled"]);
  expect(read("1 1/2 cups all-purpose flour, sifted")).toEqual([1.5, "cup", "All-purpose flour", "sifted"]);
  expect(read("5 cloves garlic")).toEqual([5, "clove", "Garlic", null]);
  expect(read("½ tsp chili flakes (optional)")).toEqual([0.5, "tsp", "Chili flakes", null, "optional"]);
  expect(read("2 eggs")).toEqual([2, "", "Eggs", null]);
  expect(read("a handful of parsley")).toEqual([null, "a handful", "Parsley", null]);
  expect(read("Salt and pepper to taste")).toEqual([null, "to taste", "Salt and pepper", null]);
  expect(read("1 (14 oz) can crushed tomatoes")).toEqual([1, "can", "Crushed tomatoes", "14 oz"]);
  expect(read("olive oil")).toEqual([null, "", "Olive oil", null]);
});

it("reads the untidy lines on real recipe pages", () => {
  expect(read("500 g / 1lb prawns (shrimp), peeled and deveined ((unpeeled weight 1kg, Note 1))")).toEqual([500, "g", "Prawns", "peeled and deveined, shrimp, unpeeled weight 1kg, Note 1"]);
  expect(read("40g / 3 tbsp unsalted butter , cubed")).toEqual([40, "g", "Unsalted butter", "cubed"]);
  expect(read("1 and 1/2 cups mashed bananas (345g)")).toEqual([1.5, "cup", "Bananas", "mashed, 345g"]);
  expect(read("optional: 3/4 cup chopped pecans")).toEqual([0.75, "cup", "Pecans", "chopped", "optional"]);
  expect(read("2 large eggs")).toEqual([2, "", "Eggs", "large"]);
  expect(read("1 can diced tomatoes")).toEqual([1, "can", "Diced tomatoes", null]);
  expect(read("Bread for mopping (")).toEqual([null, "", "Bread for mopping", null]);
});

it("reads numbers however they're written", () => {
  expect(["1/2", "2½ x", "3,5", "2-3 cloves", "a dozen eggs", "two hundred grams", "half a lemon", "1 to 2"].map((t) => readNumber(t)?.value)).toEqual([0.5, 2.5, 3.5, 3, 12, 200, 0.5, 2]);
  expect(readNumber("lemons")).toBeUndefined();
});

it("reads an amount by itself", () => {
  expect(parseAmount("4 cloves")).toEqual({ quantity: 4, unit: "clove" });
  expect(parseAmount("120ml")).toEqual({ quantity: 120, unit: "ml" });
  expect(parseAmount("a handful")).toEqual({ quantity: null, unit: "a handful" });
  expect(parseAmount("1")).toEqual({ quantity: 1, unit: "" });
  expect(parseAmount("")).toEqual({ quantity: null, unit: "" });
});
