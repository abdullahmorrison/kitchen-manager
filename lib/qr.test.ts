import { expect, it } from "vitest";
import { qrCode } from "./qr";

it("draws a code with room for its corners", () => {
  const { path, size, corners } = qrCode("http://kitchen.local:3070");
  expect((size - 17) % 4).toBe(0);
  expect(corners).toEqual([[0, 0], [size - 7, 0], [0, size - 7]]);
  expect(path).toMatch(/^(M\d+ \d+h1v1h-1z)+$/);
  expect(path).not.toMatch(/M[0-6] [0-6]h/);
});
