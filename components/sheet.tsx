"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** A panel that slides over the bottom of the screen. Tapping outside it, or Escape, closes it. */
export function Sheet({ eyebrow, title, centered, live, onClose, children }: { eyebrow: ReactNode; title: string; centered?: boolean; live?: boolean; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);
  return (
    <dialog
      ref={dialog}
      aria-label={title}
      data-live={live}
      onClose={onClose}
      onClick={(e) => e.target === dialog.current && dialog.current.close()}
      className="mx-auto mt-auto mb-0 max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-[28px] border-t border-gold/35 bg-sheet text-ink backdrop:bg-black/62"
    >
      <div className="flex flex-col gap-4 px-6 pt-3 pb-[max(2.125rem,env(safe-area-inset-bottom))]">
        <span className="h-1 w-9 self-center rounded-sm bg-[#3a3632]" />
        <header className={`flex flex-col gap-0.5 ${centered ? "text-center" : ""}`}>
          <p className="eyebrow text-gold">{eyebrow}</p>
          <h2 className="font-wonk text-[1.625rem] leading-tight font-semibold">{title}</h2>
        </header>
        {children}
      </div>
    </dialog>
  );
}
