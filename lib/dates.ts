/** The local day, as YYYY-MM-DD. The TZ setting decides what local means. */
export function dayOf(now: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** The day some days from now. */
export const daysFrom = (now: Date, days: number) => dayOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() + days));

/** What to say about a use-by day (YYYY-MM-DD): "Use by Jan 8", or "Use soon, 2 days left" as it gets close. */
export function useByNote(useBy: string, now: Date) {
  // Both as UTC midnights, so a clock change can't shift the count.
  const days = Math.round((Date.parse(useBy) - Date.parse(dayOf(now))) / 86_400_000);
  const date = new Date(useBy).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  if (days < 0) return `Past its date, ${date}`;
  if (days === 0) return "Use today";
  if (days === 1) return "Use by tomorrow";
  return days <= 3 ? `Use soon, ${days} days left` : `Use by ${date}`;
}
