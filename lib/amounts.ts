import { unitWord } from "./units";

const FRACTIONS: [number, string][] = [[0.25, "¼"], [1 / 3, "⅓"], [0.5, "½"], [2 / 3, "⅔"], [0.75, "¾"]];
const MEASURED = new Set(["g", "ml", "kg", "l"]);

/** An amount as a cook would write it: "1½ tsp", "338 g". With no quantity, the unit says it all: "to taste". */
export function formatAmount(quantity: number | null, unit: string, scale = 1) {
  if (quantity === null) return unit;
  const total = quantity * scale;
  const small = unit === "kg" || unit === "l";
  const number = MEASURED.has(unit) ? String(small ? Math.round(total * 100) / 100 : Math.max(1, Math.round(total))) : withFraction(total);
  return unit ? `${number} ${unitWord(unit, total)}` : number;
}

function withFraction(n: number) {
  const whole = Math.floor(n + 0.04);
  const rest = n - whole;
  if (rest < 0.04) return String(whole);
  const [value, sign] = FRACTIONS.reduce((best, f) => (Math.abs(f[0] - rest) < Math.abs(best[0] - rest) ? f : best));
  if (Math.abs(value - rest) > 0.04) return String(Math.round(n * 100) / 100);
  return whole ? `${whole}${sign}` : sign;
}

/** "1 hr 10 min" */
export function formatMinutes(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours && `${hours} hr`, (rest || !hours) && `${rest} min`].filter(Boolean).join(" ");
}
