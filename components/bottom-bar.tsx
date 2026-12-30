import type { ReactNode } from "react";

/** The bar for a screen's main action, in the tab bar's place. */
export function BottomBar({ children }: { children: ReactNode }) {
  return <div className="sticky bottom-0 flex flex-col gap-2.5 border-t border-gold/35 bg-bar px-6 pt-3.5 pb-[max(1.75rem,env(safe-area-inset-bottom))]">{children}</div>;
}

export const primaryButton = "flex flex-1 items-center justify-center gap-2 rounded-[14px] bg-gold py-3.5 font-semibold text-paper disabled:opacity-60";
export const roundButton = "flex size-9 shrink-0 items-center justify-center rounded-full border border-line bg-raised";
