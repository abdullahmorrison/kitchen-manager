import { Icon, type IconName } from "./icon";

/** A count on the corner of a photo: swaps in use, or things to buy. */
export function Badge({ icon, count, label, className = "" }: { icon: IconName; count: number; label: string; className?: string }) {
  return (
    <span aria-label={label} role="img" className={`absolute flex items-center gap-0.75 rounded-full border-2 border-paper py-0.5 pr-1.5 pl-1.25 text-[0.625rem] leading-tight font-bold text-paper ${className}`}>
      <Icon name={icon} size={10} />
      {count}
    </span>
  );
}

/** Low or out, beside an item. Nothing when there's enough. */
export function StateBadge({ state }: { state: "have" | "low" | "out" }) {
  if (state === "have") return null;
  const colors = state === "low" ? "bg-low-bg text-low" : "bg-out-bg text-out";
  return <span className={`rounded-full px-1.75 py-0.5 text-[0.6875rem] leading-snug font-semibold tracking-[0.04em] ${colors}`}>{state === "low" ? "Low" : "Out"}</span>;
}
