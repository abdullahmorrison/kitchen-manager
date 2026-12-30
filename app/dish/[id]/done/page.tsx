import type { Metadata } from "next";
import { whatYouUsed } from "@/lib/cooking";
import { daysFrom } from "@/lib/dates";
import { getDb } from "@/lib/db";
import { LEFTOVER_DAYS } from "@/lib/pantry";
import { findDish } from "../find-dish";
import { DoneCooking } from "./done-cooking";

export const metadata: Metadata = { title: "Done cooking" };

export default async function DonePage(props: PageProps<"/dish/[id]/done">) {
  const { dish, servings } = await findDish(props);
  const goodUntil = new Date(daysFrom(new Date(), LEFTOVER_DAYS)).toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" });
  return <DoneCooking dish={{ id: dish.id, name: dish.name, rating: dish.rating }} servings={servings} goodUntil={goodUntil} {...whatYouUsed(getDb(), dish)} />;
}
