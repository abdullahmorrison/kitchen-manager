const VERBS = ["simmer", "bake", "boil", "roast", "fry", "sear", "sauté", "saute", "steam", "grill", "broil", "toast", "microwave", "chill", "rest", "marinate", "rise", "soak", "brown", "soften", "cook", "cool", "stir", "knead", "reduce", "freeze"];
const SECONDS: [RegExp, number][] = [[/^h/i, 3600], [/^m/i, 60], [/^s/i, 1]];

/** The timer a step asks for: "Simmer for 10 minutes" is a 10-minute one called Simmer. A range takes the longer time. */
export function findTimer(text: string): { label: string; seconds: number } | undefined {
  const time = /(\d+(?:\.\d+)?)(?:\s*(?:-|–|to)\s*(\d+(?:\.\d+)?))?[\s-]*(hours?|hrs?|minutes?|mins?|seconds?|secs?)\b(?:\s*(?:and\s*)?(\d+)\s*(minutes?|mins?)\b)?/i.exec(text);
  if (!time) return undefined;
  const inSeconds = (n: string, unit: string) => Number(n) * SECONDS.find(([is]) => is.test(unit))![1];
  const seconds = Math.round(inSeconds(time[2] ?? time[1], time[3]) + (time[4] ? inSeconds(time[4], time[5]) : 0));
  if (seconds < 1 || seconds > 86_400) return undefined;
  // The nearest cooking word before the time says what it's for.
  const words = text.slice(0, time.index).toLowerCase().match(/\p{L}+/gu) ?? [];
  const verb = words.findLast((w) => VERBS.includes(w)) ?? (text.toLowerCase().match(/\p{L}+/gu) ?? []).find((w) => VERBS.includes(w)) ?? "timer";
  return { label: verb.charAt(0).toUpperCase() + verb.slice(1), seconds };
}
