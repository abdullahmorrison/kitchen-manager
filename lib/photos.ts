import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const TYPES: Record<string, string> = { ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };

/** Dish photos live beside the database, in a photos folder. */
const folder = () => process.env.PHOTOS_PATH || "data/photos";

/** The file behind a photo's name, if it's a photo and it's there. */
export function findPhoto(name: string | null) {
  if (!name || !/^[\w-]+\.(jpg|png|webp)$/.test(name)) return null;
  const file = path.join(/* turbopackIgnore: true */ folder(), name);
  return fs.existsSync(file) ? { file, type: TYPES[path.extname(name)] } : null;
}

const LARGEST = 10_000_000;

/** What kind of picture some bytes are, going by how they start. */
function kindOf(bytes: Buffer) {
  if (bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return ".jpg";
  if (bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return ".png";
  if (bytes.toString("latin1", 0, 4) === "RIFF" && bytes.toString("latin1", 8, 12) === "WEBP") return ".webp";
}

/** Keep a picture, and answer with its name. */
export function savePhoto(bytes: Buffer) {
  const kind = kindOf(bytes);
  if (!kind || bytes.length > LARGEST) throw new Error("That isn’t a photo this can use");
  const name = randomUUID() + kind;
  fs.mkdirSync(/* turbopackIgnore: true */ folder(), { recursive: true });
  fs.writeFileSync(path.join(/* turbopackIgnore: true */ folder(), name), bytes);
  return name;
}

const UPLOADED = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(jpg|png|webp)$/;
const DAY = 86_400_000;

/** Clear out uploads no dish uses. Recent ones may belong to a recipe that's still being written, and files put there by hand are left alone. */
export function tidyPhotos(inUse: Set<string>, now = Date.now()) {
  if (!fs.existsSync(/* turbopackIgnore: true */ folder())) return;
  for (const name of fs.readdirSync(/* turbopackIgnore: true */ folder())) {
    if (!UPLOADED.test(name) || inUse.has(name)) continue;
    const file = path.join(/* turbopackIgnore: true */ folder(), name);
    if (now - fs.statSync(file).mtimeMs > DAY) fs.rmSync(file);
  }
}
