import fs from "node:fs/promises";
import { getDb } from "@/lib/db";
import { isOpen } from "@/lib/guests";
import { findPhoto } from "@/lib/photos";

export async function GET(_: Request, { params }: RouteContext<"/photos/[name]">) {
  const photo = findPhoto((await params).name);
  if (!photo || !isOpen(getDb())) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(await fs.readFile(photo.file)), { headers: { "Content-Type": photo.type, "Cache-Control": "private, max-age=86400" } });
}
