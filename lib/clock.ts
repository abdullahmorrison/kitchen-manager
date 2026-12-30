import type { Course } from "@/db/schema";

export type PartOfDay = "Morning" | "Midday" | "Evening";

/** The part of the day, and the Menu section that opens for it. */
export function mealtime(now: Date): { part: PartOfDay; course: Course } {
  const hour = now.getHours();
  if (hour >= 4 && hour < 11) return { part: "Morning", course: "breakfast" };
  if (hour >= 11 && hour < 16) return { part: "Midday", course: "lunch" };
  return { part: "Evening", course: "dinner" };
}
