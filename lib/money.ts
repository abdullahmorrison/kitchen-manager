/** 799 as "$7.99". */
export const dollars = (cents: number) => `$${(cents / 100).toFixed(2)}`;

/** What was typed as a price, in cents: "$7.99" is 799. Nothing if it isn't one. */
export function parsePrice(text: string) {
  const match = /^\$?\s*(\d{1,4})(?:[.,](\d{1,2}))?$/.exec(text.trim());
  return match ? Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0")) : null;
}
