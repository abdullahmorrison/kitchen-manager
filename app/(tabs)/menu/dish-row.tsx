import Link from "next/link";
import { Badge } from "@/components/badge";
import { Icon } from "@/components/icon";
import { Photo } from "@/components/photo";
import { formatMinutes } from "@/lib/amounts";
import { readinessNote, type Dish } from "@/lib/dishes";

function Rating({ rating }: { rating: number | null }) {
  if (!rating) return null;
  return (
    <span role="img" aria-label={`${rating} out of 5 stars`} className="flex items-center gap-0.75 text-[0.6875rem] font-semibold text-gold">
      <Icon name="star" size={10} />
      {rating}
    </span>
  );
}

/** Swaps in use, or how much there is to buy, on the photo's corner. */
function ReadinessBadge({ dish, className }: { dish: Dish; className: string }) {
  const { swaps, missing } = dish.readiness;
  if (missing.length) return <Badge icon="cart" count={missing.length} label={`${missing.length} to buy`} className={`bg-out ${className}`} />;
  if (swaps.length) return <Badge icon="swap" count={swaps.length} label={`${swaps.length} swapped`} className={`bg-gold ${className}`} />;
  return null;
}

/** The House Pick: a large photo with the dish under it. */
export function FeaturedDish({ dish }: { dish: Dish }) {
  const note = readinessNote(dish.readiness);
  return (
    <Link href={`/dish/${dish.id}`} className="relative flex flex-col gap-1.25">
      {dish.photo && <Photo name={dish.photo} className="h-31 w-full rounded-2xl" />}
      <ReadinessBadge dish={dish} className="-top-1.25 -right-1.25" />
      <span className="flex items-center gap-1.5 pt-1">
        <span className="eyebrow text-gold">House pick · {formatMinutes(dish.minutes)}</span>
        <Rating rating={dish.rating} />
      </span>
      <h3 className="font-wonk text-2xl leading-tight font-semibold">{dish.name}</h3>
      <p className="font-wonk text-[0.8125rem] text-soft italic">{dish.description}</p>
      {note && <p className="text-[0.6875rem] font-medium text-gold">{note}</p>}
    </Link>
  );
}

/** A line on the menu. It dims when something has to be bought first. */
export function DishRow({ dish }: { dish: Dish }) {
  const needsShop = dish.readiness.missing.length > 0;
  const note = readinessNote(dish.readiness);
  return (
    <Link href={`/dish/${dish.id}`} className={`flex ${dish.photo ? "items-center gap-3.5" : "items-start gap-2.5"}`}>
      {dish.photo ? (
        <span className="relative shrink-0">
          <Photo name={dish.photo} className={`size-14 rounded-xl ${needsShop ? "brightness-75 grayscale" : ""}`} />
          <ReadinessBadge dish={dish} className="-top-1.25 -right-1.25" />
        </span>
      ) : (
        <span className="flex h-5 w-3 shrink-0 items-center justify-center">
          <span className={`size-1.25 rotate-45 border-[1.2px] ${needsShop ? "border-muted" : "border-gold"}`} />
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex items-center gap-2">
          <h3 className={`font-wonk flex-1 leading-tight font-semibold ${needsShop ? "text-soft" : ""}`}>{dish.name}</h3>
          <Rating rating={dish.rating} />
          <span className="text-[0.6875rem] text-muted">{formatMinutes(dish.minutes)}</span>
        </span>
        <span className={`font-wonk text-xs italic ${needsShop ? "text-muted" : "text-soft"}`}>{dish.description}</span>
        {note && <span className={`text-[0.6875rem] font-medium ${needsShop ? "text-out" : "text-gold"}`}>{note}</span>}
      </span>
    </Link>
  );
}
