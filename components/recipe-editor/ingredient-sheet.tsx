"use client";

import { useState } from "react";
import { primaryButton } from "@/components/bottom-bar";
import { Choices, TextField } from "@/components/fields";
import { Icon } from "@/components/icon";
import { Sheet } from "@/components/sheet";
import { Toggle } from "@/components/toggle";
import type { DraftIngredient } from "@/lib/draft";

type Props = { ingredient: DraftIngredient; groups: string[]; onSave: (ingredient: DraftIngredient) => void; onRemove: () => void; onClose: () => void };

/** Everything about one ingredient: its amount, whether it's optional, its group and its swaps. */
export function IngredientSheet({ ingredient, groups, onSave, onRemove, onClose }: Props) {
  const [draft, setDraft] = useState(ingredient);
  const [swaps, setSwaps] = useState([...ingredient.swaps, ""]);
  const change = (part: Partial<DraftIngredient>) => setDraft({ ...draft, ...part });

  return (
    <Sheet eyebrow="Ingredient" title={ingredient.name} onClose={onClose}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          onSave({ ...draft, name: draft.name.trim(), swaps: swaps.map((s) => s.trim()).filter(Boolean) });
        }}
      >
        <TextField label="Name" required maxLength={80} list="kitchen-items" autoComplete="off" value={draft.name} onChange={(e) => change({ name: e.target.value })} />
        <div className="flex gap-4 *:min-w-0 *:flex-1">
          <TextField label="Amount" maxLength={60} placeholder="200 g" autoComplete="off" value={draft.amount} onChange={(e) => change({ amount: e.target.value })} />
          <TextField label="Note" maxLength={200} placeholder="melted" autoComplete="off" value={draft.note} onChange={(e) => change({ note: e.target.value })} />
        </div>
        {groups.length > 0 && <Choices label="Group" options={[{ value: "", label: "None" }, ...groups.map((g) => ({ value: g, label: g }))]} value={draft.group ?? ""} onPick={(g) => change({ group: g || null })} />}
        {swaps.map((swap, i) => (
          <TextField
            key={i}
            label={i ? "Or instead" : "Swap · optional"}
            maxLength={200}
            placeholder="milk + ½ lemon"
            autoComplete="off"
            value={swap}
            onChange={(e) => {
              const next = swaps.with(i, e.target.value);
              // Always leave a line for one more.
              setSwaps(next.at(-1)!.trim() ? [...next, ""] : next);
            }}
          />
        ))}
        <label className="flex cursor-pointer items-center gap-3">
          <span className="flex flex-1 flex-col gap-px">
            <span className="font-wonk leading-tight font-semibold">Optional</span>
            <span className="font-wonk text-xs text-muted italic">The dish is ready to cook without it</span>
          </span>
          <Toggle checked={draft.optional} onChange={(optional) => change({ optional })} />
        </label>
        <button type="submit" disabled={!draft.name.trim()} className={primaryButton}>
          <Icon name="check" size={17} />
          Done
        </button>
        <button type="button" onClick={onRemove} className="flex items-center justify-center gap-2 pt-2 pb-1 text-sm font-semibold text-out">
          <Icon name="trash" size={15} />
          Remove from recipe
        </button>
      </form>
    </Sheet>
  );
}
