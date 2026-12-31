import type { Metadata } from "next";
import Link from "next/link";
import { Badge, StateBadge } from "@/components/badge";
import { BottomBar, primaryButton } from "@/components/bottom-bar";
import { Icon } from "@/components/icon";
import { Photo } from "@/components/photo";
import { SectionTitle } from "@/components/section-title";
import { PLACES } from "@/db/schema";
import { formatAmount, formatMinutes } from "@/lib/amounts";
import { door } from "@/lib/doors";
import { notOnList, type Dish, type DishIngredient } from "@/lib/dishes";
import { PLACE_TITLES } from "@/lib/places";
import { getDb } from "@/lib/db";
import { listTags } from "@/lib/tags";
import { AddMissing } from "./add-missing";
import { DishTags } from "./dish-tags";
import { findDish } from "./find-dish";

export async function generateMetadata(props: PageProps<"/dish/[id]">): Promise<Metadata> {
  return { title: (await findDish(props)).dish.name };
}

function status({ swaps, missing }: Dish["readiness"]): [text: string, color: string] {
  if (missing.length) return [`${missing.length} to buy`, "text-out"];
  if (swaps.length) return [`Ready with ${swaps.length} ${swaps.length === 1 ? "swap" : "swaps"}`, "text-gold"];
  return ["Ready to cook", "text-soft"];
}

function IngredientRow({ ingredient, scale }: { ingredient: DishIngredient; scale: number }) {
  const { name, note, optional, enough, using, state } = ingredient;
  return (
    <li className="py-px">
      <div className="flex items-center gap-2">
        {using && <span className="text-gold"><Icon name="swap" size={12} /></span>}
        <span className={`flex flex-1 items-center gap-2 text-[0.9375rem] font-medium ${optional ? "text-soft" : ""}`}>
          {using ? (
            <span>
              <s className="text-muted">{name}</s> {using.name}
            </span>
          ) : (
            name
          )}
          {note && !using && <span className="font-wonk text-xs font-normal text-soft italic">{note}</span>}
          {optional && <span className="font-wonk text-xs font-normal text-muted italic">optional</span>}
          {!using && <StateBadge state={enough ? state : state === "have" ? "low" : state} />}
        </span>
        <span className="text-sm text-soft">{formatAmount(ingredient.quantity, ingredient.unit, scale)}</span>
      </div>
      {using && (
        <p className="font-wonk text-xs text-gold italic">
          No {name.toLowerCase()}, so using {using.name.toLowerCase()}
        </p>
      )}
    </li>
  );
}

export default async function DishPage(props: PageProps<"/dish/[id]">) {
  const { dish, servings } = await findDish(props);
  const { by } = await props.searchParams;
  const guest = door() === "guests";
  const hasGroups = dish.ingredients.some((i) => i.group);
  const byGroup = hasGroups && by !== "place";
  const groups = byGroup
    ? [...Map.groupBy(dish.ingredients, (i) => i.group ?? "Other")]
    : PLACES.map((p) => [PLACE_TITLES[p], dish.ingredients.filter((i) => i.place === p)] as const).filter(([, list]) => list.length);
  const link = (to: { servings?: number; by?: string }) => `/dish/${dish.id}?${new URLSearchParams({ servings: String(to.servings ?? servings), by: to.by ?? (byGroup ? "group" : "place") })}`;
  const [statusText, statusColor] = status(dish.readiness);
  const views = [{ key: "group", label: hasGroups ? "Recipe groups" : "No recipe groups", active: byGroup }, { key: "place", label: "Where it is", active: !byGroup }];

  return (
    <>
      <main className="flex flex-1 flex-col gap-2.5 px-6 pt-1.5 pb-5">
        <div className="relative">
          {dish.photo && <Photo name={dish.photo} className="h-23 w-full rounded-[18px]" />}
          <Link href={`/menu?course=${dish.course}`} aria-label="Back to the menu" className={`flex size-8.5 items-center justify-center rounded-full bg-paper/92 ${dish.photo ? "absolute top-2.5 left-2.5" : "border border-line"}`}>
            <Icon name="chevron-left" size={15} />
          </Link>
          {!guest && (
            <Link href={`/dish/${dish.id}/edit`} aria-label="Edit recipe" className={`absolute flex size-8.5 items-center justify-center rounded-full bg-paper/92 ${dish.photo ? "top-2.5 right-2.5" : "top-0 right-0 border border-line"}`}>
              <Icon name="pencil" size={14} />
            </Link>
          )}
          {dish.photo && dish.readiness.swaps.length > 0 && !dish.readiness.missing.length && (
            <Badge icon="swap" count={dish.readiness.swaps.length} label={`${dish.readiness.swaps.length} swapped`} className="top-4 right-13 bg-gold" />
          )}
        </div>
        <div className="flex items-center gap-2">
          <p className="eyebrow flex-1 text-gold">
            {dish.course} · {formatMinutes(dish.minutes)}
          </p>
          <div role="group" aria-label="Servings" className="flex items-center rounded-full border border-line text-[0.8125rem] font-semibold">
            {servings > 1 ? (
              <Link href={link({ servings: servings - 1 })} replace scroll={false} aria-label="Fewer servings" className="px-2.5 py-1.5">
                <Icon name="minus" size={12} />
              </Link>
            ) : (
              <span className="px-2.5 py-1.5 text-muted">
                <Icon name="minus" size={12} />
              </span>
            )}
            <span aria-live="polite">{servings}</span>
            <Link href={link({ servings: servings + 1 })} replace scroll={false} aria-label="More servings" className="px-2.5 py-1.5">
              <Icon name="plus" size={12} />
            </Link>
          </div>
        </div>
        <h1 className="font-wonk text-[1.75rem] leading-tight font-semibold">{dish.name}</h1>
        <div className="flex flex-wrap items-center gap-1.5">
          {dish.rating && (
            <>
              <div role="img" aria-label={`${dish.rating} out of 5 stars`} className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <span key={n} className={n <= dish.rating! ? "text-gold" : "text-line"}>
                    <Icon name="star" size={17} />
                  </span>
                ))}
              </div>
              <span className="mx-1 h-4 w-px bg-line" />
            </>
          )}
          {!guest && <DishTags dishId={dish.id} dishName={dish.name} tags={dish.tags} all={listTags(getDb())} />}
        </div>
        <nav aria-label="Group ingredients by" className="flex gap-4.5 text-[0.8125rem]">
          {views.map(({ key, label, active }) => {
            const look = `flex flex-col gap-1 ${active ? "font-semibold" : "font-medium text-muted"}`;
            if (key === "group" && !hasGroups) return <span key={key} className={look}>{label}</span>;
            return (
              <Link key={key} href={link({ by: key })} replace scroll={false} aria-current={active ? "true" : undefined} className={look}>
                {label}
                {active && <span className="h-0.5 w-6 bg-gold" />}
              </Link>
            );
          })}
        </nav>
        <SectionTitle title="Ingredients" note={statusText} noteClass={statusColor} />
        {groups.map(([title, list]) => (
          <section key={title} className="flex flex-col gap-1.5">
            <h3 className={`eyebrow pt-1.5 ${byGroup ? "text-gold" : "text-muted"}`}>{title}</h3>
            <ul className="flex flex-col gap-1.5">
              {list.map((i) => (
                <IngredientRow key={i.id} ingredient={i} scale={dish.scale} />
              ))}
            </ul>
          </section>
        ))}
      </main>
      {!guest && (
        <BottomBar>
          {dish.readiness.missing.length > 0 && <AddMissing dishId={dish.id} servings={servings} missing={dish.readiness.missing.length} toAdd={notOnList(getDb(), dish).length} />}
          <Link href={`/dish/${dish.id}/cook?servings=${servings}`} className={primaryButton}>
            <Icon name="steps" size={18} />
            Cooking mode
          </Link>
        </BottomBar>
      )}
    </>
  );
}
