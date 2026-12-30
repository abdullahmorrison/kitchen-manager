/** The local day, as YYYY-MM-DD. The TZ setting decides what local means. */
export function dayOf(now: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
