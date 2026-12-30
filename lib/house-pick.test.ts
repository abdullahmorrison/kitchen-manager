import { expect, it } from "vitest";
import { housePick } from "./house-pick";

const dish = (name: string, rating: number | null, more: { photo?: null; missing?: string[] } = {}) => ({ name, rating, photo: more.photo === null ? null : "x.jpg", readiness: { swaps: [], missing: more.missing ?? [] } });
const day = (n: number) => new Date(2027, 0, n, 9);

it("rotates daily through the top-rated dishes", () => {
  const dishes = [dish("A", 5), dish("B", 4), dish("C", 3)];
  const week = [1, 2, 3, 4].map((n) => housePick(dishes, day(n))!.name);
  expect(new Set(week)).toEqual(new Set(["A", "B"]));
  expect(week[0]).toBe(week[2]);
  expect(week[0]).not.toBe(week[1]);
});

it("skips dishes without a photo or with something missing", () => {
  expect(housePick([dish("A", 5, { photo: null }), dish("B", 5, { missing: ["Eggs"] }), dish("C", null)], day(1))!.name).toBe("C");
  expect(housePick([dish("A", 5, { photo: null })], day(1))).toBeUndefined();
});
