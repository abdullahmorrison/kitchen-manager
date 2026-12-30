/** Servings from the address bar, or nothing if it isn't a sensible number. */
export function parseServings(value: string | string[] | undefined) {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= 99 ? n : undefined;
}
