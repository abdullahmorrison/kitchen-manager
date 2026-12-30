/** One name for however something is written: "Lemon", "lemons" and " LEMONS " are the same thing. */
export function keyOf(name: string) {
  const words = name.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]+/gu, " ").trim().split(" ");
  return words.map(singular).join(" ");
}

function singular(word: string) {
  if (word.length < 4 || /(ss|us|is)$/.test(word)) return word;
  if (word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (/(oes|shes|ches|xes|sses)$/.test(word)) return word.slice(0, -2);
  return word.replace(/s$/, "");
}

/** One of something: "Green onions" is "Green onion". */
export const oneOf = (name: string) => name.replace(/\S+$/, singular);

/** "  olive oil" as it's shown: "Olive oil". */
export function tidyName(name: string) {
  const text = name.trim().replace(/\s+/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}
