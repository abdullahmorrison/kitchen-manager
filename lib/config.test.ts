import { afterEach, describe, expect, it, vi } from "vitest";
import { config } from "./config";

afterEach(() => vi.unstubAllEnvs());

describe("config", () => {
  it("works with nothing set", () => {
    vi.stubEnv("KITCHEN_NAME", undefined);
    vi.stubEnv("STORE_NAME", undefined);
    expect(config()).toEqual({ kitchenName: "My Kitchen", storeName: "Safeway", productsUrl: "https://world.openfoodfacts.org" });
  });

  it("treats a blank setting as not set", () => {
    vi.stubEnv("KITCHEN_NAME", "");
    expect(config().kitchenName).toBe("My Kitchen");
  });

  it("uses what's set", () => {
    vi.stubEnv("KITCHEN_NAME", "Sam’s Kitchen");
    vi.stubEnv("STORE_NAME", "Corner Shop");
    expect(config()).toEqual({ kitchenName: "Sam’s Kitchen", storeName: "Corner Shop", productsUrl: "https://world.openfoodfacts.org" });
  });
});
