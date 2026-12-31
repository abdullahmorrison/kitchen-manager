"use client";

import { useState, type ReactNode } from "react";
import { ItemSheet } from "./item-sheet";

/** A button that opens the sheet for adding an item. */
export function AddItem({ children, label, className }: { children: ReactNode; label?: string; className: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" aria-label={label} onClick={() => setOpen(true)} className={className}>
        {children}
      </button>
      {open && <ItemSheet onClose={() => setOpen(false)} />}
    </>
  );
}
