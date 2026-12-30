const join = (names: string[]) => (names.length < 3 ? names.join(" and ") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

/** What's about to join the Shopping list: "Eggs ran out and butter is low, so both are on your list". */
export function listNote(out: string[], low: string[]) {
  const total = out.length + low.length;
  if (!total) return undefined;
  const lower = (names: string[]) => join(names.map((n) => n.toLowerCase()));
  const parts = [out.length && `${lower(out)} ran out`, low.length && `${lower(low)} ${low.length > 1 || low[0].endsWith("s") ? "are" : "is"} low`].filter(Boolean);
  const text = `${parts.join(" and ")}, so ${total === 1 ? "that’s" : total === 2 ? "both are" : "they’re"} on your list`;
  return text.charAt(0).toUpperCase() + text.slice(1);
}
