"use client";

import type { InputHTMLAttributes, ReactNode } from "react";
import { Icon } from "./icon";

/** A gold label over a line to type on. */
export function TextField({ label, aside, ...input }: { label: string; aside?: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex flex-col gap-1.5 border-b border-line pb-2 focus-within:border-gold">
      <span className="eyebrow text-gold">{label}</span>
      <span className="flex items-center gap-2">
        <input {...input} className={`font-wonk min-w-0 flex-1 bg-transparent text-lg leading-snug outline-none placeholder:font-normal placeholder:text-muted placeholder:italic ${input.type === "date" && !input.value ? "text-muted" : "font-semibold"}`} />
        {aside}
      </span>
    </label>
  );
}

/** A gold label over a set of choices. */
export function Choices<T extends string | number>({ label, options, value, onPick }: { label: string; options: { value: T; label: string }[]; value: T | undefined; onPick: (value: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-col gap-2">
      <span className="eyebrow text-gold">{label}</span>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button key={o.value} type="button" role="radio" aria-checked={o.value === value} onClick={() => onPick(o.value)} className={chip(o.value === value)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export const chip = (on: boolean) => `flex items-center gap-1.25 rounded-full border px-3 py-1.5 text-[0.8125rem] leading-snug ${on ? "border-gold/50 bg-gold-bg font-semibold text-gold" : "border-line font-medium text-soft"}`;

/** Two or three choices side by side in one pill. */
export function Segmented<T extends string>({ label, options, value, small, onPick }: { label: string; options: { value: T; label: string }[]; value: T; small?: boolean; onPick: (value: T) => void }) {
  return (
    <span role="radiogroup" aria-label={label} className="flex shrink-0 gap-0.5 rounded-full border border-line p-0.75">
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={o.value === value} onClick={() => onPick(o.value)} className={`rounded-full leading-snug ${small ? "px-2.25 py-1 text-[0.6875rem]" : "px-3 py-1.5 text-[0.8125rem]"} ${o.value === value ? "bg-gold-bg font-semibold text-gold" : "font-medium text-muted"}`}>
          {o.label}
        </button>
      ))}
    </span>
  );
}

/** A number to tap up and down, or type over. It's text while it's typed, so it can be empty for a moment. */
export function Stepper({ label, value, onChange, by = 1 }: { label: string; value: string; onChange: (value: string) => void; by?: number }) {
  const step = (change: number) => onChange(String(Math.max(0, (Number(value) || 0) + change)));
  const button = "flex size-8 items-center justify-center rounded-full bg-raised";
  return (
    <span role="group" aria-label={label} className="flex shrink-0 items-center gap-1 rounded-full border border-line p-1.5">
      <button type="button" aria-label={`Less: ${label}`} onClick={() => step(-by)} className={button}>
        <Icon name="minus" size={14} />
      </button>
      <input inputMode="decimal" aria-label={label} value={value} onFocus={(e) => e.target.select()} onChange={(e) => onChange(e.target.value.replace(",", ".").replace(/[^\d.]/g, ""))} className="font-wonk w-8 bg-transparent text-center text-[1.375rem] leading-tight font-semibold outline-none" />
      <button type="button" aria-label={`More: ${label}`} onClick={() => step(by)} className={button}>
        <Icon name="plus" size={14} />
      </button>
    </span>
  );
}
