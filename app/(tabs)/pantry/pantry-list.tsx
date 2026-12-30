"use client";

import { useState } from "react";
import { StateBadge } from "@/components/badge";
import { Icon } from "@/components/icon";
import { SectionTitle } from "@/components/section-title";
import { PLACES } from "@/db/schema";
import { formatAmount } from "@/lib/amounts";
import type { PantryItem } from "@/lib/pantry";
import { PLACE_TITLES } from "@/lib/places";
import { ItemSheet } from "./item-sheet";

// The shelf is everything that isn't cold.
const FILTERS: { label: string; keep: (item: PantryItem) => boolean }[] = [
  { label: "All", keep: () => true },
  { label: "Fridge", keep: (i) => i.place === "fridge" },
  { label: "Freezer", keep: (i) => i.place === "freezer" },
  { label: "Shelf", keep: (i) => i.place !== "fridge" && i.place !== "freezer" },
  { label: "Low or out", keep: (i) => i.state !== "have" },
];

export function PantryList({ items }: { items: PantryItem[] }) {
  const [filter, setFilter] = useState(FILTERS[0]);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<PantryItem>();
  const wanted = search.trim().toLowerCase();
  const shown = items.filter((i) => filter.keep(i) && i.name.toLowerCase().includes(wanted));

  return (
    <>
      <label className="flex items-center gap-2.5 border-b border-line pb-2 focus-within:border-gold">
        <span className="text-muted">
          <Icon name="search" size={16} />
        </span>
        <input type="search" aria-label="Search the pantry" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} className="font-wonk min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted placeholder:italic" />
      </label>
      <div role="group" aria-label="Show" className="flex gap-4 text-[0.8125rem]">
        {FILTERS.map((f) => (
          <button key={f.label} type="button" aria-pressed={f === filter} onClick={() => setFilter(f)} className={`flex flex-col gap-1 ${f === filter ? "font-semibold" : "font-medium text-muted"}`}>
            {f.label}
            {f === filter && <span className="h-0.5 w-5 bg-gold" />}
          </button>
        ))}
      </div>
      <p className="font-wonk text-[0.8125rem] text-soft italic">Things you can count, like eggs, keep a number. Everything else is just have, low or out.</p>
      {!shown.length && <p className="font-wonk py-6 text-center text-soft italic">Nothing here.</p>}
      {PLACES.map((place) => {
        const here = shown.filter((i) => i.place === place);
        if (!here.length) return null;
        return (
          <section key={place} className="flex flex-col gap-3.5">
            <SectionTitle title={PLACE_TITLES[place]} note={`${here.length} ${here.length === 1 ? "item" : "items"}`} />
            <ul className="divide-y divide-line">
              {here.map((item) => (
                <li key={item.id}>
                  <button type="button" onClick={() => setEditing(item)} className="flex w-full items-center gap-3 py-1.75 text-left">
                    <span aria-hidden className="w-5 text-center font-emoji text-soft">
                      {item.emoji}
                    </span>
                    <span className="flex flex-1 flex-col gap-px">
                      <span className="font-wonk leading-tight font-semibold">{item.name}</span>
                      {item.note && <span className="font-wonk text-xs text-muted italic">{item.note}</span>}
                    </span>
                    {item.count !== null && (
                      <span className="font-wonk flex items-baseline gap-1">
                        <span className={`font-semibold ${item.state === "out" ? "text-out" : ""}`}>{formatAmount(item.count, "")}</span>
                        <span className="text-xs text-muted italic">{item.unit}</span>
                      </span>
                    )}
                    <StateBadge state={item.state} />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {editing && <ItemSheet key={editing.id} item={editing} onClose={() => setEditing(undefined)} />}
    </>
  );
}
