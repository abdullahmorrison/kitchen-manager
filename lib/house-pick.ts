import type { Readiness } from "./stock";

type Candidate = { photo: string | null; rating: number | null; readiness: Readiness };

/** The day's featured dish: it rotates daily through the top-rated ones that can be cooked now. It needs a photo. */
export function housePick<T extends Candidate>(dishes: T[], now: Date): T | undefined {
  const able = dishes.filter((d) => d.photo && !d.readiness.missing.length);
  const top = able.filter((d) => (d.rating ?? 0) >= 4);
  const pool = top.length ? top : able;
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000);
  return pool[day % pool.length];
}
