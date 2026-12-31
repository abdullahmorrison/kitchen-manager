import { expect, it } from "vitest";
import { fullUpc, readCode, recall, remember, shortName } from "./barcodes";
import { openDb } from "./db";
import { listPantry, addItem, editItem } from "./pantry";

it("reads a product's number however it's printed", () => {
  const same = { product: "0070038640349" };
  for (const code of ["070038640349", "0070038640349", "00070038640349", "https://id.gs1.org/01/00070038640349/10/ABC?17=270101", "(01)00070038640349(17)270101", "\u001d010007003864034917270101"]) expect([code, readCode(code)]).toEqual([code, same]);
  expect(readCode("96385074")).toEqual({ product: "96385074" });
  expect(readCode(fullUpc("04252614"))).toEqual({ product: "0042100005264" });
  // Misread by a digit.
  expect(readCode("070038640348")).toBeUndefined();
});

it("knows what isn't a product", () => {
  expect(readCode("https://example.com/win")).toEqual({ link: true });
  expect(readCode("WIFI:S:Home;;")).toEqual({ link: true });
  expect(readCode("Grandma’s jam")).toEqual({ words: "Grandma’s jam" });
  expect(readCode("12345")).toBeUndefined();
});

it("calls a product what it's called here", () => {
  const db = openDb(":memory:");
  expect(shortName(db, "Horizon Organic Whole Milk, 64 fl oz", "Horizon")).toBe("Organic whole milk");
  expect(shortName(db, "NUTELLA 400g", "Ferrero, Nutella")).toBe("Nutella");
  expect(shortName(db, "7Up")).toBe("7Up");
  addItem(db, { name: "Milk", place: "fridge", amount: { state: "low" }, useBy: null });
  expect(shortName(db, "Horizon Organic Whole Milk, 64 fl oz", "Horizon")).toBe("Milk");
  expect(shortName(db, "Coconut Milk")).toBe("Coconut milk");
  expect(shortName(db, "Milk chocolate")).toBe("Milk chocolate");
});

it("remembers what a code was called, also after a rename", () => {
  const db = openDb(":memory:");
  addItem(db, { name: "Milk", place: "fridge", amount: { state: "have" }, useBy: null });
  remember(db, "0070038640349", "milk", "fridge");
  editItem(db, listPantry(db)[0].id, { name: "Whole milk", place: "fridge", amount: { state: "have" }, useBy: null });
  expect(recall(db, "0070038640349")).toMatchObject({ name: "Whole milk", place: "fridge" });
});
