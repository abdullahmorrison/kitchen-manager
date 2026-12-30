import { expect, it } from "vitest";
import { formatClock, secondsLeft, toggleTimer } from "./timer";

it("keeps time while running, and holds it while paused", () => {
  const running = toggleTimer({ left: 600 }, 0);
  expect(secondsLeft(running, 18_000)).toBe(582);
  const paused = toggleTimer(running, 18_000);
  expect(secondsLeft(paused, 500_000)).toBe(582);
  expect(secondsLeft(toggleTimer(paused, 500_000), 510_000)).toBe(572);
});

it("stops at zero", () => {
  expect(secondsLeft({ endsAt: 1000 }, 99_000)).toBe(0);
});

it("reads like a clock", () => {
  expect([582, 0, 3900].map(formatClock)).toEqual(["09:42", "00:00", "1:05:00"]);
});
