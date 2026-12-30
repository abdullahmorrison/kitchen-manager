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
