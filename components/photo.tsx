/** A dish's photo, cropped to fill its box. */
export function Photo({ name, className }: { name: string; className: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- already sized for a phone, and served from the kitchen's own folder
  return <img src={`/photos/${name}`} alt="" className={`object-cover ${className}`} />;
}
