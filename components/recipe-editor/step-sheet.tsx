"use client";

import { useState } from "react";
import { primaryButton } from "@/components/bottom-bar";
import { Icon } from "@/components/icon";
import { Sheet } from "@/components/sheet";
import { formatClock } from "@/lib/timer";
import { findTimer } from "@/lib/timers";
import { roman } from "@/lib/roman";

type Props = { number: number; count: number; text: string; onSave: (text: string) => void; onMove: (by: -1 | 1) => void; onRemove: () => void; onClose: () => void };

/** Change a step, move it, or take it out. */
export function StepSheet({ number, count, text: before, onSave, onMove, onRemove, onClose }: Props) {
  const [text, setText] = useState(before);
  const timer = findTimer(text);
  const move = "flex-1 rounded-xl border border-line py-2.5 text-sm font-semibold disabled:text-muted";
  return (
    <Sheet eyebrow="Edit" title={`Step ${roman(number)}`} onClose={onClose}>
      <textarea aria-label="What to do" rows={4} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} className="resize-none rounded-[14px] border border-line bg-transparent p-3.5 text-[0.9375rem] leading-normal outline-none focus:border-gold" />
      <p className="font-wonk text-xs text-muted italic">{timer ? `${timer.label} timer, ${formatClock(timer.seconds)}` : "Say how long, like “simmer for 10 minutes”, and it gets a timer."}</p>
      <div className="flex gap-2.5">
        <button type="button" disabled={number === 1} onClick={() => onMove(-1)} className={move}>
          Move up
        </button>
        <button type="button" disabled={number === count} onClick={() => onMove(1)} className={move}>
          Move down
        </button>
      </div>
      <button type="button" disabled={!text.trim()} onClick={() => onSave(text.trim())} className={primaryButton}>
        <Icon name="check" size={17} />
        Done
      </button>
      <button type="button" onClick={onRemove} className="flex items-center justify-center gap-2 pt-2 pb-1 text-sm font-semibold text-out">
        <Icon name="trash" size={15} />
        Remove step
      </button>
    </Sheet>
  );
}
