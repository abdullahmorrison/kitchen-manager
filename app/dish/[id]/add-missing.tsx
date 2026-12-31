"use client";

import Link from "next/link";
import { useTransition } from "react";
import { Icon } from "@/components/icon";
import { addMissing } from "./actions";

/** Puts what's missing on the Shopping list, or says it's already there. */
export function AddMissing({ dishId, servings, missing, toAdd }: { dishId: number; servings: number; missing: number; toAdd: number }) {
  const [busy, start] = useTransition();
  if (!toAdd) {
    return (
      <Link href="/shopping" className="font-wonk flex items-center justify-center gap-1.5 text-xs text-soft italic">
        <Icon name="cart" size={12} />
        {missing === 1 ? "What’s missing is" : `All ${missing} missing things are`} on your Shopping list
      </Link>
    );
  }
  return (
    <button type="button" disabled={busy} onClick={() => start(() => addMissing(dishId, servings))} className="flex items-center justify-center gap-2 rounded-[14px] border border-line py-3 text-[0.9375rem] font-semibold disabled:opacity-60">
      <Icon name="cart" size={16} />
      Add {toAdd === 1 ? "what’s missing" : `${toAdd} missing things`} to Shopping
    </button>
  );
}
