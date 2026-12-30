import { defineConfig, devices } from "@playwright/test";
import { DATABASE_PATH } from "./e2e/helpers";

// End-to-end tests in a real browser, against a production build (it's what ships) on a throwaway database.
const PORT = 3211;

export default defineConfig({
  testDir: "e2e",
  testMatch: "*.e2e.ts", // not *.test.ts, which Vitest runs
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  projects: [{ name: "phone", use: { ...devices["Pixel 7"] } }],
  webServer: {
    command: `next build && next start --port ${PORT}`,
    env: { DATABASE_PATH, PHOTOS_PATH: "e2e/.data/photos", KITCHEN_NAME: "Test Kitchen", STORE_NAME: "Test Store" },
    url: `http://localhost:${PORT}/menu`,
    timeout: 300_000,
  },
});
