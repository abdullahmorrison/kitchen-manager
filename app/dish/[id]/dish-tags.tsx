"use client";

import { useOptimistic, useState, useTransition } from "react";
import { primaryButton } from "@/components/bottom-bar";
import { chip } from "@/components/fields";
import { Icon } from "@/components/icon";
import { Sheet } from "@/components/sheet";
import type { Tag } from "@/lib/tags";
import { createTag, setDishTag } from "../../tag-actions";

/** A dish's tags, and a chip that opens a sheet to change them. */
export function DishTags({ dishId, dishName, tags, all }: { dishId: number; dishName: string; tags: Tag[]; all: Tag[] }) {
  const [open, setOpen] = useState(false);
  const look = "rounded-full border px-2.5 py-1 text-xs leading-snug";
  return (
    <>
      {tags.map((t) => (
        <span key={t.id} className={`${look} border-line text-soft`}>
          {t.name}
        </span>
      ))}
      <button type="button" aria-label="Add or remove tags" onClick={() => setOpen(true)} className={`${look} border-dashed border-muted font-medium text-muted`}>
        + Tag
      </button>
      {open && <TagSheet dishId={dishId} dishName={dishName} tags={tags} all={all} onClose={() => setOpen(false)} />}
    </>
  );
}

function TagSheet({ dishId, dishName, tags, all, onClose }: { dishId: number; dishName: string; tags: Tag[]; all: Tag[]; onClose: () => void }) {
  const [, start] = useTransition();
  const [chosen, choose] = useOptimistic(new Set(tags.map((t) => t.id)), (now, id: number) => now.symmetricDifference(new Set([id])));
  return (
    <Sheet eyebrow={`Tags · ${dishName}`} title="Tags for this dish" onClose={onClose}>
      <div className="flex flex-col gap-2">
        <span className="eyebrow text-muted">Tap to add or remove</span>
        <div className="flex flex-wrap gap-1.5">
          {all.map((t) => {
            const on = chosen.has(t.id);
            const toggle = () =>
              start(async () => {
                choose(t.id);
                await setDishTag(dishId, t.id, !on);
              });
            return (
              <button key={t.id} type="button" aria-pressed={on} onClick={toggle} className={chip(on)}>
                {on && <Icon name="check" size={11} />}
                {t.name}
              </button>
            );
          })}
        </div>
      </div>
      <NewTag onAdd={(name) => start(() => createTag(name, dishId))} />
      <button type="button" onClick={onClose} className={primaryButton}>
        Done
      </button>
    </Sheet>
  );
}

function NewTag({ onAdd }: { onAdd: (name: string) => void }) {
  const [name, setName] = useState("");
  return (
    <form
      className="flex items-end gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) return;
        onAdd(name);
        setName("");
      }}
    >
      <label className="flex min-w-0 flex-1 flex-col gap-1.5 border-b border-line pb-2 focus-within:border-gold">
        <span className="eyebrow text-gold">New tag</span>
        <input value={name} maxLength={30} placeholder="Grill, Picnic…" onChange={(e) => setName(e.target.value)} className="font-wonk min-w-0 bg-transparent text-lg leading-snug font-semibold outline-none placeholder:font-normal placeholder:text-muted placeholder:italic" />
      </label>
      <button type="submit" disabled={!name.trim()} className="rounded-full bg-gold px-4 py-2 text-[0.8125rem] font-semibold text-paper disabled:opacity-60">
        Add
      </button>
    </form>
  );
}
