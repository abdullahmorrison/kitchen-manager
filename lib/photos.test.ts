import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { findPhoto } from "./photos";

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
