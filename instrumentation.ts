// Runs once on server start: opening the database applies pending migrations.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { getDb } = await import("@/lib/db");
  const db = getDb();
  (await import("@/lib/sections")).ensureSections(db);
  if (process.env.SAMPLE_KITCHEN === "1") (await import("@/lib/sample")).loadSample(db);
}
