import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { findPhoto, savePhoto, tidyPhotos } from "./photos";

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);

let dir: string;
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "photos-"));
  vi.stubEnv("PHOTOS_PATH", path.join(dir, "photos"));
  fs.mkdirSync(path.join(dir, "photos"));
  fs.writeFileSync(path.join(dir, "photos/soup.jpg"), "");
  fs.writeFileSync(path.join(dir, "secret.jpg"), "");
});
afterEach(() => {
  vi.unstubAllEnvs();
  fs.rmSync(dir, { recursive: true });
});

it("finds a photo by name", () => {
  expect(findPhoto("soup.jpg")?.type).toBe("image/jpeg");
  expect(findPhoto("missing.jpg")).toBeNull();
  expect(findPhoto(null)).toBeNull();
});

it("never leaves the photos folder", () => {
  expect(findPhoto("../secret.jpg")).toBeNull();
  expect(findPhoto("kitchen.db")).toBeNull();
});

it("keeps an upload under a name of its own", () => {
  const name = savePhoto(JPEG);
  expect(findPhoto(name)?.type).toBe("image/jpeg");
  expect(savePhoto(JPEG)).not.toBe(name);
});

it("only takes pictures, whatever they claim to be", () => {
  expect(() => savePhoto(Buffer.from("<svg onload=alert(1)>"))).toThrow("isn’t a photo");
});

it("clears out old uploads no dish uses", () => {
  const [used, unused] = [savePhoto(JPEG), savePhoto(JPEG)];
  tidyPhotos(new Set([used]));
  expect(findPhoto(unused)).not.toBeNull(); // too recent
  tidyPhotos(new Set([used]), Date.now() + 2 * 86_400_000);
  expect([used, unused, "soup.jpg"].map((name) => findPhoto(name) !== null)).toEqual([true, false, true]); // soup.jpg was put there by hand
});
