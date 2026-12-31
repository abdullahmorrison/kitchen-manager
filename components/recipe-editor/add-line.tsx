"use client";

import { useState } from "react";
import { Icon } from "@/components/icon";

/** A gold "add" button that turns into a line to type on. Enter adds and stays for the next one; several pasted lines are added at once. */
export function AddLine({ label, placeholder, once, onAdd }: { label: string; placeholder: string; once?: boolean; onAdd: (lines: string[]) => void }) {
  const [text, setText] = useState<string>();
  if (text === undefined) {
    return (
      <button type="button" onClick={() => setText("")} className="flex items-center gap-1.5 self-start pt-0.5 text-[0.8125rem] font-semibold text-gold">
        <Icon name="plus" size={13} />
        {label}
      </button>
    );
  }
  const add = (lines: string[]) => {
    const said = lines.map((l) => l.trim()).filter(Boolean);
    if (said.length) onAdd(said);
    return said.length > 0;
  };
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setText(add([text]) && !once ? "" : undefined);
      }}
      className="flex items-center gap-2 border-b border-gold pb-1"
    >
      <input
        autoFocus
        aria-label={label}
        placeholder={placeholder}
        autoComplete="off"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onPaste={(e) => {
          const lines = e.clipboardData.getData("text").split(/\r?\n/);
          if (lines.length < 2 || once) return;
          e.preventDefault();
          add([text + lines[0], ...lines.slice(1)]);
          setText("");
        }}
        onBlur={() => {
          add([text]);
          setText(undefined);
        }}
        className="min-w-0 flex-1 bg-transparent text-[0.9375rem] font-medium outline-none placeholder:font-normal placeholder:text-muted"
      />
      {/* Keeps the line focused, so leaving it doesn't add twice. */}
      <button type="submit" onPointerDown={(e) => e.preventDefault()} className="rounded-full bg-gold px-3 py-1 text-xs font-semibold text-paper">
        Add
      </button>
    </form>
  );
}
