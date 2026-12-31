"use client";

import { useState, type ReactNode } from "react";

/** A name being typed in a list, with Save beside it, after anything else to do with it. Saving nothing puts it away. */
export function NameForm({ label, name: before = "", busy, children, onSave, onCancel }: { label: string; name?: string; busy: boolean; children?: ReactNode; onSave: (name: string) => void; onCancel: () => void }) {
  const [name, setName] = useState(before);
  return (
    <form
      className="flex items-center gap-3.5 py-2.5"
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim() && name.trim() !== before) onSave(name.trim());
        else onCancel();
      }}
    >
      <input aria-label={label} autoFocus maxLength={40} value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Escape" && onCancel()} className="font-wonk min-w-0 flex-1 border-b-2 border-gold bg-transparent pb-1 leading-tight font-semibold outline-none" />
      {children}
      <button type="submit" disabled={busy} className="rounded-full bg-gold px-3 py-1.5 text-xs font-semibold text-paper disabled:opacity-60">
        Save
      </button>
    </form>
  );
}
