"use server";

import type { Draft } from "@/lib/draft";
import { fetchPage } from "@/lib/fetch-page";
import { readRecipePage } from "@/lib/recipe-page";

export type Found = { draft: Draft; from: string } | { problem: string };

/** Read the recipe on a web page. */
export async function getRecipe(link: string): Promise<Found> {
  const text = String(link).trim();
  const url = URL.parse(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  if (!url?.hostname.includes(".")) return { problem: "That doesn’t look like a link." };
  let html: string;
  try {
    html = await fetchPage(url);
  } catch {
    return { problem: "I couldn’t open that page. Some sites don’t let apps in, so you may need to type this one." };
  }
  const draft = readRecipePage(html);
  return draft ? { draft, from: url.hostname.replace(/^www\./, "") } : { problem: "I couldn’t find a recipe on that page. You can still type it yourself." };
}
