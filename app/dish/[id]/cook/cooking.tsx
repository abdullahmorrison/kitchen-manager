"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BottomBar, primaryButton, roundButton } from "@/components/bottom-bar";
import { Icon } from "@/components/icon";
import { SectionTitle } from "@/components/section-title";
import { roman } from "@/lib/roman";
import { formatClock, secondsLeft, toggleTimer, type Timer } from "@/lib/timer";

type Step = {
  id: number;
  text: string;
  timer?: { label: string; seconds: number };
  ingredients: { id: number; name: string; amount: string }[];
};

export function Cooking({ dish, servings, steps }: { dish: { id: number; name: string }; servings: number; steps: Step[] }) {
  const [index, setIndex] = useState(0);
  // Every step's timer lives here, so one keeps running while the next step is on screen.
  const [timers, setTimers] = useState<Record<number, Timer>>({});
  const [now, setNow] = useState(0);
  const ticking = Object.values(timers).some((t) => t.endsAt !== undefined);
  useEffect(() => {
    if (!ticking) return;
    const tick = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(tick);
  }, [ticking]);
  const step = steps[index];
  const done = `/dish/${dish.id}/done?servings=${servings}`;
  const timerOf = (s: Step): Timer => timers[s.id] ?? { left: s.timer!.seconds };
  const press = (s: Step, at: number) => {
    const timer = timerOf(s);
    setNow(at);
    setTimers({ ...timers, [s.id]: secondsLeft(timer, at) ? toggleTimer(timer, at) : { left: s.timer!.seconds } });
  };

  return (
    <>
      <main className="flex flex-1 flex-col gap-4.5 px-6 pt-1.5 pb-5">
        <header className="flex items-center gap-3">
          <Link href={`/dish/${dish.id}?servings=${servings}`} aria-label="Stop cooking" className={roundButton}>
            <Icon name="x" size={16} />
          </Link>
          <div className="flex flex-1 flex-col items-center gap-0.5">
            <p className="eyebrow text-gold">{steps.length ? `Cooking · Step ${index + 1} of ${steps.length}` : "Cooking"}</p>
            <h1 className="font-wonk text-[1.0625rem] leading-tight font-semibold">{dish.name}</h1>
          </div>
          <span className="size-9" />
        </header>
        <div aria-hidden className="flex gap-1.5">
          {steps.map((s, i) => (
            <span key={s.id} className={`h-0.75 flex-1 rounded-sm ${i <= index ? "bg-gold" : "bg-line"}`} />
          ))}
        </div>
        {step && (
          <>
            <div aria-live="polite" className="font-wonk flex flex-col gap-2.5 pt-2.5">
              <p className="text-sm text-gold italic">Step {roman(index + 1)}</p>
              <p className="text-3xl leading-[1.27] font-semibold">{step.text}</p>
            </div>
            {step.ingredients.length > 0 && (
              <>
                <SectionTitle title="For this step" />
                <ul className="flex flex-col gap-2">
                  {step.ingredients.map(({ id, name, amount }) => (
                    <li key={id} className="flex items-center gap-2.5">
                      <span className="flex w-3 justify-center">
                        <span className="size-1.25 rotate-45 bg-gold" />
                      </span>
                      <span className="flex-1 text-[0.9375rem] font-medium">{name}</span>
                      <span className="text-sm text-soft">{amount}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {steps
              .filter((s) => s.timer && (s === step || timerOf(s).endsAt !== undefined))
              .map((s) => {
                const timer = timerOf(s);
                const running = timer.endsAt !== undefined;
                const left = secondsLeft(timer, now);
                return (
                  <section key={s.id} aria-label={`${s.timer!.label} timer`} className="flex items-center gap-3 rounded-[18px] border border-gold/50 py-4 pr-4 pl-5 text-gold">
                    <div className="flex flex-1 flex-col">
                      <h2 className="eyebrow">{left ? s.timer!.label : `${s.timer!.label} · Done`}</h2>
                      <p role="timer" className="font-wonk text-[2.875rem] leading-tight font-semibold tabular-nums">
                        {formatClock(left)}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={left ? (running ? "Pause timer" : "Start timer") : "Reset timer"}
                      onClick={() => press(s, Date.now())}
                      className="flex size-12 items-center justify-center rounded-full bg-gold text-paper"
                    >
                      <Icon name={left ? (running ? "pause" : "play") : "x"} size={21} />
                    </button>
                  </section>
                );
              })}
          </>
        )}
      </main>
      <BottomBar>
        <div className="flex gap-3">
          {index > 0 && (
            <button type="button" aria-label="Previous step" onClick={() => setIndex(index - 1)} className="flex size-12.5 items-center justify-center rounded-full border border-line">
              <Icon name="chevron-left" size={22} />
            </button>
          )}
          {index < steps.length - 1 ? (
            <button type="button" onClick={() => setIndex(index + 1)} className={primaryButton}>
              Next step
            </button>
          ) : (
            <Link href={done} className={primaryButton}>
              Done cooking
            </Link>
          )}
        </div>
      </BottomBar>
    </>
  );
}
