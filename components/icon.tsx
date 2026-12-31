export type IconName =
  | "barcode"
  | "camera"
  | "cart"
  | "check"
  | "chevron-left"
  | "chevron-right"
  | "clock"
  | "copy"
  | "gear"
  | "grip"
  | "image"
  | "jar"
  | "link"
  | "minus"
  | "moon"
  | "pause"
  | "pencil"
  | "play"
  | "plus"
  | "qr"
  | "search"
  | "sort"
  | "star"
  | "steps"
  | "sun"
  | "sunrise"
  | "swap"
  | "tag"
  | "trash"
  | "type"
  | "utensils"
  | "x";

/** A one-color icon from public/icons, drawn in the current text color. */
export function Icon({ name, size }: { name: IconName; size: number }) {
  const mask = `url(/icons/${name}.svg) center / contain no-repeat`;
  return <span aria-hidden className="block shrink-0 bg-current" style={{ width: size, height: size, mask, WebkitMask: mask }} />;
}
