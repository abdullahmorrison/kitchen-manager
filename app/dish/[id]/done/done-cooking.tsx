"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { BottomBar, primaryButton, roundButton } from "@/components/bottom-bar";
import { Stepper } from "@/components/fields";
import { Icon } from "@/components/icon";
import { SectionTitle } from "@/components/section-title";
import { StatePicker } from "@/components/state-picker";
import { Toggle } from "@/components/toggle";
import type { State } from "@/db/schema";
import { formatAmount } from "@/lib/amounts";
import type { Used } from "@/lib/cooking";
import { listNote } from "@/lib/list-note";
import { updatePantry } from "./actions";

type Props = { dish: { id: number; name: string; rating: number | null }; servings: number; goodUntil: string; used: Used[]; skipped: string[] };

export function DoneCooking({ dish, servings, goodUntil, used, skipped }: Props) {
  const [rating, setRating] = useState(dish.rating ?? undefined);
  const [states, setStates] = useState<Record<number, State>>({});
  // Often one is eaten right away.
  const [left, setLeft] = useState(String(Math.max(1, servings - 1)));
  const [keeping, setKeeping] = useState(false);
  const leftovers = keeping ? Number(left) : 0;
  const [saving, startSaving] = useTransition();
  const stateOf = (line: Used) => states[line.itemId] ?? line.state;
  const joining = (state: State) => used.filter((l) => l.listed && stateOf(l) === state).map((l) => l.name);
  const note = listNote(joining("out"), joining("low"));
  const count = used.length + skipped.length;

  return (
    <>
      <main className="flex flex-1 flex-col gap-3 px-6 pt-1.5 pb-5">
        <Link href="/menu" aria-label="Close without updating the pantry" className={roundButton}>
          <Icon name="x" size={16} />
        </Link>
        <header className="flex flex-col gap-1">
          <p className="eyebrow text-gold">Finished · {dish.name}</p>
          <h1 className="font-wonk text-3xl leading-tight font-semibold">Bon appétit</h1>
          <p className="font-wonk text-sm leading-[1.36] text-soft italic">Things you count, like eggs, come off on their own. Tap anything else that ran low or out.</p>
        </header>
        <fieldset className="flex items-center gap-3 rounded-[14px] border border-line px-3.5 py-2.5">
          <legend className="sr-only">Rating</legend>
          <span className="font-wonk flex-1 font-semibold">How was it?</span>
          <span className="flex">
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n} className={`cursor-pointer px-0.75 has-focus-visible:outline-2 ${rating && n <= rating ? "text-gold" : "text-line"}`}>
                <input type="radio" name="rating" className="sr-only" checked={rating === n} onChange={() => setRating(n)} aria-label={`${n} ${n === 1 ? "star" : "stars"}`} />
                <Icon name="star" size={22} />
              </label>
            ))}
          </span>
        </fieldset>
        <SectionTitle title="What you used" note={`${count} ${count === 1 ? "item" : "items"}`} />
        <ul className="divide-y divide-line">
          {used.map((line) => (
            <UsedRow key={line.itemId} line={line} state={stateOf(line)} onPick={(state) => setStates({ ...states, [line.itemId]: state })} />
          ))}
          {skipped.map((name) => (
            <li key={name} className="flex flex-col gap-px py-1.75 text-muted">
              <span className="text-[0.9375rem] font-medium">{name}</span>
              <span className="font-wonk text-xs italic">Skipped · optional</span>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2.5 border-t border-line pt-3">
          <label htmlFor="leftovers" className="flex flex-1 cursor-pointer flex-col gap-px">
            <span className="text-[0.9375rem] font-medium">Save leftovers</span>
            <span className="font-wonk text-xs text-muted italic">
              {left || 0} {left === "1" ? "serving" : "servings"}, good until {goodUntil}
            </span>
          </label>
          {keeping && <Stepper label="Servings left" value={left} onChange={setLeft} />}
          <Toggle id="leftovers" checked={keeping} onChange={setKeeping} />
        </div>
      </main>
      <BottomBar>
        {note && (
          <p aria-live="polite" className="font-wonk flex items-center justify-center gap-1.5 text-center text-xs text-soft italic">
            <Icon name="cart" size={12} />
            {note}
          </p>
        )}
        <button type="button" disabled={saving} onClick={() => startSaving(() => updatePantry(dish.id, servings, { rating, states, leftovers }))} className={primaryButton}>
          <Icon name="check" size={18} />
          Update pantry
        </button>
      </BottomBar>
    </>
  );
}

function UsedRow({ line, state, onPick }: { line: Used; state: State; onPick: (state: State) => void }) {
  const short = line.counted && state !== "have";
  const notes = [line.insteadOf && `Used instead of ${line.insteadOf.toLowerCase()}`, line.counted && "Counted for you", short && line.listed && "now on your list"].filter(Boolean);
  return (
    <li className="flex items-center gap-2.5 py-1.75">
      {line.insteadOf && (
        <span className="text-gold">
          <Icon name="swap" size={13} />
        </span>
      )}
      <span className="flex flex-1 flex-col gap-px">
        <span className="text-[0.9375rem] font-medium">{line.name}</span>
        {notes.length > 0 && <span className={`font-wonk text-xs italic ${short ? "text-out" : "text-gold"}`}>{notes.join(" · ")}</span>}
      </span>
      {line.counted ? (
        <span className={`text-sm font-semibold ${short ? "text-out" : ""}`}>
          −{formatAmount(line.takes, "")} · {formatAmount(line.left, "")} left
        </span>
      ) : (
        <StatePicker name={line.name} state={state} onPick={onPick} />
      )}
    </li>
  );
}
