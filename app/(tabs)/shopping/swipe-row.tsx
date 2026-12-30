"use client";

import { useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/icon";

/** How far a row has to be pulled before letting go counts. */
const COMMIT = 88;
const REST = 104;

/** A row that slides: left for Not now, right for Remove. The same two are buttons for keyboards and screen readers. */
export function SwipeRow({ name, onSkip, onRemove, children }: { name: string; onSkip: () => void; onRemove: () => void; children: ReactNode }) {
  const [pull, setPull] = useState(0);
  const start = useRef<{ x: number; y: number; sliding: boolean } | undefined>(undefined);

  const end = (commit: boolean) => {
    if (commit && start.current?.sliding) {
      if (pull <= -COMMIT) onSkip();
      if (pull >= COMMIT) onRemove();
    }
    start.current = undefined;
    setPull(0);
  };

  return (
    <div
      className="relative touch-pan-y select-none"
      onPointerDown={(e) => {
        start.current = { x: e.clientX, y: e.clientY, sliding: false };
      }}
      onPointerMove={(e) => {
        const from = start.current;
        if (!from) return;
        const dx = e.clientX - from.x;
        if (!from.sliding) {
          if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(e.clientY - from.y)) return;
          from.sliding = true;
          e.currentTarget.setPointerCapture(e.pointerId); // also keeps the slide from ending as a tap
        }
        setPull(Math.max(-REST, Math.min(REST, dx)));
      }}
      onPointerUp={() => end(true)}
      onPointerCancel={() => end(false)}
    >
      {pull > 0 && (
        <span className="absolute inset-y-0 left-0 flex w-24 items-center justify-center gap-1.5 rounded-[10px] bg-out-bg text-[0.625rem] font-semibold tracking-[0.18em] text-out uppercase">
          <Icon name="trash" size={13} />
          Remove
        </span>
      )}
      {pull < 0 && (
        <span className="absolute inset-y-0 right-0 flex w-24 items-center justify-center gap-1.5 rounded-[10px] bg-[#2e2618] text-[0.625rem] font-semibold tracking-[0.18em] text-gold uppercase">
          <Icon name="clock" size={13} />
          Not now
        </span>
      )}
      <div className={`relative bg-paper ${pull ? "" : "transition-transform"}`} style={{ transform: `translateX(${pull}px)` }}>
        {children}
      </div>
      <span className="sr-only focus-within:not-sr-only focus-within:flex focus-within:gap-4 focus-within:text-xs focus-within:text-gold">
        <button type="button" aria-label={`Not now: ${name}`} onClick={onSkip}>
          Not now
        </button>
        <button type="button" aria-label={`Remove ${name} for good`} onClick={onRemove}>
          Remove for good
        </button>
      </span>
    </div>
  );
}
