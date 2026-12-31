"use client";

import { useOptimistic, useTransition } from "react";
import { Toggle } from "@/components/toggle";
import { setGuestMode } from "./actions";
import { settingRow, SettingText } from "./rows";

export function GuestMode({ on }: { on: boolean }) {
  const [shown, show] = useOptimistic(on);
  const [, start] = useTransition();
  return (
    <label className={`${settingRow} cursor-pointer`}>
      <SettingText title="Guest mode" text="Guests can browse the menu without changing your pantry" />
      <Toggle
        checked={shown}
        onChange={(next) =>
          start(async () => {
            show(next);
            await setGuestMode(next);
          })
        }
      />
    </label>
  );
}
