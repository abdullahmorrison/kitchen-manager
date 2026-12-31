import { expect, it } from "vitest";
import { plain, readDuration, readRecipePage } from "./recipe-page";

const page = (...data: unknown[]) => `<html><head>${data.map((d) => `<script class="x" type="application/ld+json">${typeof d === "string" ? d : JSON.stringify(d)}</script>`).join("")}</head></html>`;
const recipe = {
  "@type": ["Recipe", "NewsArticle"],
  name: "Garlic Butter Shrimp Pasta &amp; Lemon",
  description: "Garlicky shrimp in a silky sauce. My family has loved this for years and years.",
  recipeIngredient: ["200 grams spaghetti", "300 g shrimp, peeled &amp; deveined", "&frac12; teaspoon chili flakes (optional)"],
  recipeInstructions: [
    { "@type": "HowToSection", name: "Pasta", itemListElement: [{ "@type": "HowToStep", text: "Boil the spaghetti for 9 minutes." }] },
    { "@type": "HowToStep", text: "Melt the <b>butter</b>." },
  ],
  totalTime: "PT1H5M",
  recipeYield: ["4", "4 servings"],
  recipeCategory: "Main Course",
};

it("reads the recipe a site publishes, wherever it is on the page", () => {
  const draft = readRecipePage(page("{broken", { "@type": "WebSite" }, { "@context": "https://schema.org", "@graph": [{ "@type": "Person" }, recipe] }))!;
  expect(draft).toMatchObject({ name: "Garlic Butter Shrimp Pasta & Lemon", description: "Garlicky shrimp in a silky sauce.", course: "dinner", minutes: 65, servings: 4 });
  expect(draft.ingredients.map((i) => [i.amount, i.name, i.note, i.optional])).toEqual([["200 g", "Spaghetti", "", false], ["300 g", "Shrimp", "peeled & deveined", false], ["½ tsp", "Chili flakes", "", true]]);
  expect(draft.steps.map((s) => s.text)).toEqual(["Boil the spaghetti for 9 minutes.", "Melt the butter."]);
});

it("takes steps written as one text, and fills in what's missing", () => {
  const draft = readRecipePage(page({ "@type": "Recipe", name: "Soup", recipeIngredient: ["1 onion"], recipeInstructions: "<p>Chop.</p><p>Simmer.</p>", prepTime: "PT10M", cookTime: "PT20M" }))!;
  expect(draft).toMatchObject({ minutes: 30, servings: 2, course: "lunch", description: "" });
  expect(draft.steps.map((s) => s.text)).toEqual(["Chop.", "Simmer."]);
});

it("says so when there's no recipe", () => {
  expect(readRecipePage("<html>Hello</html>")).toBeUndefined();
  expect(readRecipePage(page({ "@type": "Recipe", name: "Empty", recipeIngredient: [] }))).toBeUndefined();
});

it("reads text and times", () => {
  expect(plain("Bake at 350&#176;F &amp;amp; rest&nbsp;it")).toBe("Bake at 350°F & rest it");
  expect(["PT45M", "P0DT1H30M", "PT90S", "soon", undefined].map(readDuration)).toEqual([45, 90, 0, 0, 0]);
});
