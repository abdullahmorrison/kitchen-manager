import { encode } from "uqr";

/**
 * A QR code as an SVG path, one unit to a square, without the three corners, which are drawn on their own.
 * There's enough spare in it to cover the middle.
 */
export function qrCode(text: string) {
  const { data, size } = encode(text, { ecc: "H", border: 0 });
  const inCorner = (x: number, y: number) => (y < 7 && (x < 7 || x >= size - 7)) || (y >= size - 7 && x < 7);
  const path = data.flatMap((row, y) => row.flatMap((on, x) => (on && !inCorner(x, y) ? [`M${x} ${y}h1v1h-1z`] : []))).join("");
  return { path, size, corners: [[0, 0], [size - 7, 0], [0, size - 7]] as [number, number][] };
}
export type Qr = ReturnType<typeof qrCode>;
