const NUMERALS: [number, string][] = [[50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];

/** 4 as "IV", the way steps are numbered. */
export function roman(n: number): string {
  const next = NUMERALS.find(([value]) => value <= n);
  return next ? next[1] + roman(n - next[0]) : "";
}
