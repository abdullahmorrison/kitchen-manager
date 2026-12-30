"use client";

import { startTransition, useEffect, useOptimistic, useState, type ReactNode } from "react";
import { StateBadge } from "@/components/badge";
import { Icon } from "@/components/icon";
import { goldButton, PageHeader } from "@/components/page-header";
import { SectionTitle } from "@/components/section-title";
import { dollars } from "@/lib/money";
import type { Section } from "@/lib/sections";
import type { ShoppingEntry } from "@/lib/shopping";
import { remove, setChecked, skip, undoRemove } from "./actions";
import { EntrySheet, type Known } from "./entry-sheet";
import { SwipeRow } from "./swipe-row";

type Change = { itemId: number; status: ShoppingEntry["status"] | "removed" };

export function ShoppingList({ entries, storeName, sections, known, children }: { entries: ShoppingEntry[]; storeName: string; sections: Section[]; known: Known[]; children: ReactNode }) {
  // Show each tap right away; the server's answer replaces it.
  const [shown, change] = useOptimistic(entries, (list, { itemId, status }: Change) =>
    status === "removed" ? list.filter((e) => e.itemId !== itemId) : list.map((e) => (e.itemId === itemId ? { ...e, status } : e)),
  );
  const [removed, setRemoved] = useState<ShoppingEntry>();
  const [sheet, setSheet] = useState<ShoppingEntry | "new">();
  useEffect(() => {
    if (!removed) return;
    const hide = setTimeout(() => setRemoved(undefined), 8000);
    return () => clearTimeout(hide);
  }, [removed]);
  const [showSkipped, setShowSkipped] = useState(false);

  const save = (next: Change, action: () => Promise<void>) =>
    startTransition(async () => {
      change(next);
      await action();
    });

  const list = shown.filter((e) => e.status !== "skipped");
  const skipped = shown.filter((e) => e.status === "skipped");
  const total = list.reduce((sum, e) => sum + (e.priceCents ?? 0), 0);

  return (
    <div className="flex flex-1 flex-col gap-2.25">
      <PageHeader eyebrow={`${storeName} · In store order`} title="Shopping">
        {list.length > 0 && (
          <div className="font-wonk text-right">
            <p className="text-[0.9375rem] font-semibold text-gold">
              {list.filter((e) => e.status === "checked").length} of {list.length}
            </p>
            {total > 0 && <p className="text-xs text-muted italic">about {dollars(total)}</p>}
          </div>
        )}
        <button type="button" aria-label="Add to Shopping" onClick={() => setSheet("new")} className={goldButton}>
          <Icon name="plus" size={16} />
        </button>
      </PageHeader>
      {list.length ? (
        <>
          <p className="font-wonk text-[0.8125rem] leading-[1.4] text-soft italic">Low and out items land here on their own. Swipe left for “Not now”, swipe right to remove it for good.</p>
          {[...Map.groupBy(list, (e) => e.section)].map(([section, group]) => (
            <section key={section} className="flex flex-col gap-2.25">
              <SectionTitle title={section} />
              <ul className="flex flex-col gap-1">
                {group.map((entry) => (
                  <li key={entry.itemId}>
                    <EntryRow
                      entry={entry}
                      onCheck={(checked) => save({ itemId: entry.itemId, status: checked ? "checked" : "open" }, () => setChecked(entry.itemId, checked))}
                      onOpen={() => setSheet(entry)}
                      onSkip={() => save({ itemId: entry.itemId, status: "skipped" }, () => skip(entry.itemId, true))}
                      onRemove={() => {
                        setRemoved(entry);
                        save({ itemId: entry.itemId, status: "removed" }, () => remove(entry.itemId));
                      }}
                    />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </>
      ) : (
        children
      )}
      {skipped.length > 0 && (
        <section className="border-t border-line pt-2.5">
          <button type="button" aria-expanded={showSkipped} onClick={() => setShowSkipped(!showSkipped)} className="flex w-full items-center gap-2.5 text-left">
            <span className="flex flex-1 flex-col">
              <span className="text-sm font-medium text-soft">Skipped for now · {skipped.length}</span>
              <span className="font-wonk text-xs text-muted italic">{skipped.map((e, i) => (i ? e.name.toLowerCase() : e.name)).join(", ")} · tap to add back</span>
            </span>
            <span className={`text-muted transition-transform ${showSkipped ? "rotate-90" : ""}`}>
              <Icon name="chevron-right" size={16} />
            </span>
          </button>
          {showSkipped && (
            <ul className="flex flex-wrap gap-2 pt-2.5">
              {skipped.map((e) => (
                <li key={e.itemId}>
                  <button type="button" aria-label={`Add ${e.name} back`} onClick={() => save({ itemId: e.itemId, status: "open" }, () => skip(e.itemId, false))} className="flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs font-medium text-soft">
                    <Icon name="plus" size={12} />
                    {e.name}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
      {removed && (
        <div role="status" className="sticky bottom-28 mt-auto flex items-center gap-3 rounded-[14px] border border-line bg-raised px-4 py-2">
          <span className="text-out">
            <Icon name="trash" size={14} />
          </span>
          <p className="font-wonk flex-1 text-[0.8125rem] italic">{removed.name} removed. It won’t be added again.</p>
          <button
            type="button"
            onClick={() => {
              setRemoved(undefined);
              startTransition(() => undoRemove(removed.itemId, removed.byHand));
            }}
            className="py-2 text-[0.6875rem] font-semibold tracking-[0.18em] text-gold uppercase"
          >
            Undo
          </button>
        </div>
      )}
      {sheet && <EntrySheet storeName={storeName} sections={sections} known={known} entry={sheet === "new" ? undefined : sheet} onClose={() => setSheet(undefined)} />}
    </div>
  );
}

function EntryRow({ entry, onCheck, onOpen, onSkip, onRemove }: { entry: ShoppingEntry; onCheck: (checked: boolean) => void; onOpen: () => void; onSkip: () => void; onRemove: () => void }) {
  const checked = entry.status === "checked";
  const row = (
    <div className="flex items-center gap-3">
      <label className="flex flex-1 cursor-pointer items-center gap-3 py-0.5">
        <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onCheck(e.target.checked)} aria-label={entry.name} />
        <span className={`flex size-5.5 shrink-0 items-center justify-center rounded-full peer-focus-visible:outline-2 ${checked ? "bg-gold text-paper" : "border-[1.5px] border-[#4a453e]"}`}>{checked && <Icon name="check" size={13} />}</span>
        <span className={`flex flex-1 flex-col gap-px ${checked ? "text-muted" : ""}`}>
          <span className={`text-[0.9375rem] leading-snug font-medium ${checked ? "line-through" : ""}`}>{entry.name}</span>
          <span className="font-wonk text-[0.6875rem] text-muted italic">{entry.reason}</span>
        </span>
        {!checked && <StateBadge state={entry.state} />}
      </label>
      <button type="button" aria-label={`Price and aisle of ${entry.name}`} onClick={onOpen} className={`-my-1 -mr-2 px-2 py-3 text-xs ${checked || entry.priceCents === null ? "text-muted" : "text-soft"}`}>
        {entry.priceCents === null ? "+ Price" : dollars(entry.priceCents)}
      </button>
    </div>
  );
  // What's already in the cart isn't skipped or removed.
  if (checked) return row;
  return (
    <SwipeRow name={entry.name} onSkip={onSkip} onRemove={onRemove}>
      {row}
    </SwipeRow>
  );
}
