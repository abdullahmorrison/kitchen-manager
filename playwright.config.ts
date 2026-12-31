import { defineConfig, devices } from "@playwright/test";
import { ASSISTANT_URL, DATABASE_PATH, GUESTS_URL } from "./e2e/helpers";

// End-to-end tests in a real browser, against a production build (it's what ships) on a throwaway database.
const PORT = 3211;
const env = { DATABASE_PATH, PHOTOS_PATH: "e2e/.data/photos", KITCHEN_NAME: "Test Kitchen", STORE_NAME: "Test Store", ASSISTANT_URL, GUESTS_URL, APP_URL: "https://kitchen.example.com", PRODUCTS_URL: "http://localhost:3214" };

export default defineConfig({
  testDir: "e2e",
  testMatch: "*.e2e.ts", // not *.test.ts, which Vitest runs
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  projects: [{ name: "phone", use: { ...devices["Pixel 7"] } }],
  // They start in order, so the others find the build and the database ready.
  webServer: [
    { command: "node e2e/products.mjs 3214", url: "http://localhost:3214/", timeout: 10_000 },
    { command: `next build && next start --port ${PORT}`, env, url: `http://localhost:${PORT}/menu`, timeout: 300_000 },
    { command: `next start --port ${new URL(ASSISTANT_URL).port}`, env: { ...env, DOOR: "assistant" }, url: `${ASSISTANT_URL}/.well-known/oauth-authorization-server`, timeout: 60_000 },
    { command: `next start --port ${new URL(GUESTS_URL).port}`, env: { ...env, DOOR: "guests" }, url: `${GUESTS_URL}/menu`, timeout: 60_000 },
  ],
});
