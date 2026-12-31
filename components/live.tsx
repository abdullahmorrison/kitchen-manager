"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { News } from "@/lib/activity";
import { roman } from "@/lib/roman";
import { primaryButton } from "./bottom-bar";
import { Icon } from "./icon";
import { Sheet } from "./sheet";

/** Pages where something is being typed or cooked, which a sheet shouldn't cover. */
const BUSY = /^\/add|\/(edit|cook|done)$/;

/** Keeps the app up to date while it's on screen, and shows what an assistant does as it does it. */
export function Live() {
  const router = useRouter();
  const busyPage = BUSY.test(usePathname());
  const [news, setNews] = useState<News[]>([]);
  const [open, setOpen] = useState(false);
  const busy = useRef(busyPage);
  useEffect(() => {
    busy.current = busyPage;
  }, [busyPage]);

  useEffect(() => {
    let source: EventSource | undefined;
    let seen: string | undefined;
    const connect = () => {
      source = new EventSource(seen === undefined ? "/live" : `/live?after=${seen}`);
      source.addEventListener("hello", (e) => (seen = e.lastEventId));
      source.addEventListener("change", () => router.refresh());
      source.addEventListener("news", (e) => {
        seen = e.lastEventId;
        setNews((before) => [...before, JSON.parse(e.data)]);
        // Something else that's open stays in front.
        if (!busy.current && !document.querySelector("dialog[open]:not([data-live])")) setOpen(true);
      });
    };
    // Phones drop the connection when the app is put away, so do it neatly and catch up afterwards.
    const comeOrGo = () => {
      source?.close();
      if (document.visibilityState !== "visible") return;
      connect();
      router.refresh();
    };
    if (document.visibilityState === "visible") connect();
    document.addEventListener("visibilitychange", comeOrGo);
    return () => {
      source?.close();
      document.removeEventListener("visibilitychange", comeOrGo);
    };
  }, [router]);

  const close = () => {
    setOpen(false);
    setNews([]);
  };
  if (!news.length) return null;
  if (!open) return <Notice key={news.length} news={news} onOpen={() => setOpen(true)} onGone={close} />;
  return <LiveSheet news={news} onClose={close} />;
}

/** A line at the top of the screen for when something else has the attention. */
function Notice({ news, onOpen, onGone }: { news: News[]; onOpen: () => void; onGone: () => void }) {
  const gone = useRef(onGone);
  useEffect(() => {
    gone.current = onGone;
  });
  useEffect(() => {
    // It stays until it's been on screen for 8 seconds, and an open sheet covers it.
    let left = 8;
    const timer = setInterval(() => {
      if (!document.querySelector("dialog[open]") && --left === 0) gone.current();
    }, 1000);
    return () => clearInterval(timer);
  }, []);
  const last = news.at(-1)!;
  return (
    <div role="status" className="arrive fixed inset-x-6 top-[max(0.75rem,env(safe-area-inset-top))] z-20 mx-auto max-w-md">
      <button type="button" onClick={onOpen} className="flex w-full items-center gap-2.5 rounded-full border border-gold/50 bg-sheet px-4 py-2.5 text-left text-sm shadow-lg shadow-black/50">
        <Dot />
        <span className="min-w-0 flex-1 truncate">
          <span className="font-semibold">{last.who}</span> · {last.what.title}
        </span>
        <span className="font-semibold text-gold">See</span>
      </button>
    </div>
  );
}

const Dot = () => <span className="inline-block size-1.75 shrink-0 animate-pulse rounded-full bg-gold" />;

function LiveSheet({ news, onClose }: { news: News[]; onClose: () => void }) {
  const router = useRouter();
  const end = useRef<HTMLDivElement>(null);
  const last = news.at(-1)!;
  useEffect(() => {
    // Follow along as the lines come in.
    const following = setInterval(() => end.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 250);
    const timer = setTimeout(() => clearInterval(following), delay(last.what.lines.length) + 600);
    return () => {
      clearInterval(following);
      clearTimeout(timer);
    };
  }, [last]);

  return (
    <Sheet live eyebrow={<><Dot /> {last.who}, live</>} title={last.what.title} onClose={onClose}>
      <div className="-mx-6 max-h-[55dvh] overflow-y-auto px-6">
        {news.map((n) => (
          <section key={n.id} className="pb-1">
            {n !== last && <h3 className="eyebrow pt-2 pb-1 text-muted">{n.what.title}</h3>}
            <ul className="divide-y divide-line">
              {n.what.lines.map((line, i) => (
                <li key={i} style={{ animationDelay: `${delay(i)}ms` }} className="arrive flex items-center gap-3 py-2">
                  {line.step ? (
                    <span className="font-wonk w-5 self-start text-center text-sm text-gold italic">{roman(line.step)}</span>
                  ) : (
                    line.emoji && (
                      <span aria-hidden className="w-5 text-center font-emoji text-soft">
                        {line.emoji}
                      </span>
                    )
                  )}
                  <span className="flex min-w-0 flex-1 flex-col gap-px">
                    <span className={line.step ? "text-sm leading-snug" : `font-wonk leading-tight font-semibold ${line.gone ? "text-muted line-through" : ""}`}>{line.name}</span>
                    {line.detail && <span className="font-wonk text-xs text-muted italic">{line.detail}</span>}
                  </span>
                  {line.amount && <span className="font-wonk text-right font-semibold text-gold">{line.amount}</span>}
                </li>
              ))}
            </ul>
          </section>
        ))}
        <div ref={end} />
      </div>
      <div className="flex gap-3">
        {last.what.href && (
          <button
            type="button"
            onClick={() => {
              router.push(last.what.href!);
              onClose();
            }}
            className="flex flex-1 items-center justify-center gap-2 rounded-[14px] border border-line py-3.5 font-semibold"
          >
            <Icon name="chevron-right" size={16} />
            Open
          </button>
        )}
        <button type="button" onClick={onClose} className={primaryButton}>
          Done
        </button>
      </div>
    </Sheet>
  );
}

/** One after another, but never slow for a long list. */
const delay = (line: number) => Math.round(250 + 2500 * (1 - Math.exp(-line / 8)));
