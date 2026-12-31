import type { Place } from "@/db/schema";

/** Places as short choices. */
export const PLACE_LABELS: Record<Place, string> = { fridge: "Fridge", freezer: "Freezer", shelf: "Shelf", counter: "Counter", spices: "Spices" };

/** Places as headings. */
export const PLACE_TITLES: Record<Place, string> = { ...PLACE_LABELS, spices: "Spices and baking" };
