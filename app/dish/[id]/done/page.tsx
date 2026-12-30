import type { Metadata } from "next";
import { whatYouUsed } from "@/lib/cooking";
import { getDb } from "@/lib/db";
import { findDish } from "../find-dish";
import { DoneCooking } from "./done-cooking";

export const metadata: Metadata = { title: "Done cooking" };

export default async function DonePage(props: PageProps<"/dish/[id]/done">) {
  const { dish, servings } = await findDish(props);
  return <DoneCooking dish={{ id: dish.id, name: dish.name, rating: dish.rating }} servings={servings} {...whatYouUsed(getDb(), dish)} />;
}
