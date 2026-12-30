import type { Metadata } from "next";
import { formatAmount } from "@/lib/amounts";
import { getSteps } from "@/lib/cooking";
import { getDb } from "@/lib/db";
import { findDish } from "../find-dish";
import { Cooking } from "./cooking";

export async function generateMetadata(props: PageProps<"/dish/[id]/cook">): Promise<Metadata> {
  return { title: `Cooking ${(await findDish(props)).dish.name}` };
}

export default async function CookPage(props: PageProps<"/dish/[id]/cook">) {
  const { dish, servings } = await findDish(props);
  const steps = getSteps(getDb(), dish.id).map(({ ingredientIds, ...step }) => ({
    ...step,
    ingredients: dish.ingredients
      .filter((i) => ingredientIds.includes(i.id))
      .map((i) => ({ id: i.id, name: i.using?.name ?? i.name, amount: formatAmount(i.quantity, i.unit, dish.scale) })),
  }));
  return <Cooking dish={{ id: dish.id, name: dish.name }} servings={servings} steps={steps} />;
}
