/** A countdown. While it runs it's an end time, so it stays right when the phone sleeps. */
export type Timer = { left: number; endsAt?: undefined } | { endsAt: number; left?: undefined };

export const secondsLeft = (timer: Timer, now: number) => (timer.endsAt === undefined ? timer.left : Math.max(0, Math.ceil((timer.endsAt - now) / 1000)));

export function toggleTimer(timer: Timer, now: number): Timer {
  const left = secondsLeft(timer, now);
  return timer.endsAt === undefined ? { endsAt: now + left * 1000 } : { left };
}

/** "09:42", or "1:05:00" from an hour up. */
export function formatClock(seconds: number) {
  const two = (n: number) => String(n).padStart(2, "0");
  const hours = Math.floor(seconds / 3600);
  const rest = `${two(Math.floor(seconds / 60) % 60)}:${two(seconds % 60)}`;
  return hours ? `${hours}:${rest}` : rest;
}
