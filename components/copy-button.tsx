"use client";

import { useState } from "react";
import { Icon } from "./icon";

/** Copies some text, and says so. */
export function CopyButton({ text, label, className }: { text: string; label: string; className: string }) {
  const [said, setSaid] = useState<string>();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setSaid("Copied");
    } catch {
      // Browsers only allow it on a secure address.
      setSaid("Hold to copy");
    }
    setTimeout(() => setSaid(undefined), 2000);
  };
  return (
    <button type="button" onClick={copy} className={className}>
      <Icon name={said === "Copied" ? "check" : "copy"} size={16} />
      <span aria-live="polite">{said ?? label}</span>
    </button>
  );
}
