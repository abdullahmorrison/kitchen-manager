"use client";

import { useOptimistic, useTransition } from "react";
import { Segmented } from "@/components/fields";
import { setAddWhen } from "./actions";
import { settingRow, SettingText } from "./rows";

/** What puts an item on the Shopping list. */
export function AddWhen({ value }: { value: "low" | "out" }) {
  const [shown, show] = useOptimistic(value);
  const [, start] = useTransition();
  const pick = (next: "low" | "out") =>
    start(async () => {
      show(next);
      await setAddWhen(next);
    });
  return (
    <div className={settingRow}>
      <SettingText title="Add to Shopping when" text="An item is marked" />
      <Segmented small label="Add to Shopping when an item is" options={[{ value: "low", label: "Low or out" }, { value: "out", label: "Only out" }]} value={shown} onPick={pick} />
    </div>
  );
}
