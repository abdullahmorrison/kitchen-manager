"use client";

import { STATES, type State } from "@/db/schema";

const LABELS: Record<State, string> = { have: "Have", low: "Low", out: "Out" };
const PICKED: Record<State, string> = { have: "bg-line text-ink", low: "bg-low-bg text-low", out: "bg-out-bg text-out" };

/** Have, low or out, for something nobody counts. */
export function StatePicker({ name, state, onPick }: { name: string; state: State; onPick: (state: State) => void }) {
  return (
    <span role="radiogroup" aria-label={name} className="flex gap-0.5 rounded-full border border-line p-0.5">
      {STATES.map((s) => (
        <button key={s} type="button" role="radio" aria-checked={s === state} onClick={() => onPick(s)} className={`rounded-full px-2.25 py-0.75 text-[0.6875rem] ${s === state ? `font-semibold ${PICKED[s]}` : "font-medium text-muted"}`}>
          {LABELS[s]}
        </button>
      ))}
    </span>
  );
}
