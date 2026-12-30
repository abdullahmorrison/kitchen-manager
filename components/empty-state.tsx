import type { ReactNode } from "react";

/** What a tab shows when it has nothing in it: a picture, a line about it, and optionally what to do next. */
export function EmptyState({ art, title, text, children }: { art: "menu" | "pantry" | "shop"; title: string; text: string; children?: ReactNode }) {
  return (
    <section className="flex flex-1 flex-col items-center justify-center gap-3.5 px-1 text-center">
      <div className="flex size-55 items-center justify-center rounded-full border border-gold/18 bg-[radial-gradient(circle_closest-side,rgb(201_168_107/0.13),transparent)]">
        {/* eslint-disable-next-line @next/next/no-img-element -- a small SVG gains nothing from the image optimizer */}
        <img src={`/art/${art}.svg`} alt="" width={180} height={144} />
      </div>
      <h2 className="font-wonk text-[1.75rem] leading-tight font-semibold">{title}</h2>
      <p className="font-wonk text-[0.9375rem] leading-[1.4] text-soft italic">{text}</p>
      {children && <div className="mt-2">{children}</div>}
    </section>
  );
}
