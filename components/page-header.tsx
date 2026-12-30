import type { ReactNode } from "react";

/** The round button beside a page's title. */
export const goldButton = "flex size-9 shrink-0 items-center justify-center rounded-full bg-gold text-paper";

/** The small gold line and large title at the top of a tab, with room for a button on the right. */
export function PageHeader({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <header className="flex items-end gap-3">
      <div className="flex flex-1 flex-col gap-0.5">
        <p className="eyebrow text-gold">{eyebrow}</p>
        <h1 className="font-wonk text-[2rem] leading-tight font-semibold">{title}</h1>
      </div>
      {children}
    </header>
  );
}
