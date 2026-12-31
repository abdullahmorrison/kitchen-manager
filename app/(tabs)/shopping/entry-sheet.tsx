"use client";

import { useState, useTransition } from "react";
import { primaryButton } from "@/components/bottom-bar";
import { Choices, TextField } from "@/components/fields";
import { Icon } from "@/components/icon";
import { Sheet } from "@/components/sheet";
import { dollars, parsePrice } from "@/lib/money";
import { keyOf } from "@/lib/names";
import { pickSection, type Section } from "@/lib/sections";
import type { ShoppingEntry } from "@/lib/shopping";
import { add, changeEntry, takeOff } from "./actions";

/** What's remembered about things bought before. */
export type Known = { name: string; sectionId: number | null; priceCents: number | null };

type Props = { storeName: string; sections: Section[]; known: Known[]; entry?: ShoppingEntry; onClose: () => void };

/** Add something to the list by hand, or change the aisle and price of the entry it's given. */
export function EntrySheet({ storeName, sections, known, entry, onClose }: Props) {
  const [name, setName] = useState(entry?.name ?? "");
  const [picked, setPicked] = useState<number>();
  const [typedPrice, setTypedPrice] = useState<string>();
  const [saving, startSaving] = useTransition();

  // Until they're changed, the aisle and price are last time's, or a good guess.
  const before = known.find((k) => keyOf(k.name) === keyOf(name));
  const sectionId = picked ?? before?.sectionId ?? pickSection(sections, name);
  const price = typedPrice ?? (before?.priceCents ? dollars(before.priceCents) : "");
  const priceCents = parsePrice(price);
  const priceIsWrong = price.trim() !== "" && priceCents === null;

  const save = () =>
    startSaving(async () => {
      if (entry) await changeEntry(entry.itemId, { sectionId, priceCents });
      else await add({ name, sectionId, priceCents });
      onClose();
    });

  return (
    <Sheet eyebrow={`${storeName} · ${entry ? "On your list" : "By hand"}`} title={entry ? entry.name : "Add to Shopping"} onClose={onClose}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        {!entry && <TextField label="Item" required maxLength={80} autoFocus autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} />}
        <Choices label="Aisle" options={sections.map((s) => ({ value: s.id, label: s.name }))} value={sectionId ?? undefined} onPick={setPicked} />
        {!entry && <p className="font-wonk text-xs text-muted italic">Picked from your aisle order. Tap another to move it.</p>}
        <TextField
          label="Price · optional"
          inputMode="decimal"
          autoComplete="off"
          placeholder="$0.00"
          value={price}
          onChange={(e) => setTypedPrice(e.target.value)}
          aside={<span className={`font-wonk text-xs italic ${priceIsWrong ? "text-out" : "text-muted"}`}>{priceIsWrong ? "Type it like 7.99" : "Remembered next time"}</span>}
        />
        <button type="submit" disabled={saving || !name.trim() || priceIsWrong} className={primaryButton}>
          <Icon name={entry ? "check" : "plus"} size={17} />
          {entry ? "Save" : "Add to list"}
        </button>
        {entry && entry.status !== "checked" && (
          <button
            type="button"
            disabled={saving}
            onClick={() =>
              startSaving(async () => {
                await takeOff(entry.itemId);
                onClose();
              })
            }
            className="pt-2 pb-1 text-sm font-semibold text-soft"
          >
            Take off the list this time
          </button>
        )}
      </form>
    </Sheet>
  );
}
