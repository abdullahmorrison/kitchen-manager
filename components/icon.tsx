export type IconName = "cart" | "chevron-left" | "gear" | "jar" | "minus" | "moon" | "plus" | "star" | "sun" | "sunrise" | "swap" | "utensils";

/** A one-color icon from public/icons, drawn in the current text color. */
export function Icon({ name, size }: { name: IconName; size: number }) {
  const mask = `url(/icons/${name}.svg) center / contain no-repeat`;
  return <span aria-hidden className="block shrink-0 bg-current" style={{ width: size, height: size, mask, WebkitMask: mask }} />;
}
