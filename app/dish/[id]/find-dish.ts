import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import { getDish } from "@/lib/dishes";
import { isOpen } from "@/lib/guests";
import { parseServings } from "@/lib/servings";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

/** The dish a page is about, sized for the servings in the address bar. */
export async function findDish({ params, searchParams }: Props) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const asked = parseServings(query.servings);
  const db = getDb();
  if (!isOpen(db)) notFound();
  const dish = getDish(db, Number(id), asked);
  if (!dish) notFound();
  return { dish, servings: asked ?? dish.servings };
}
