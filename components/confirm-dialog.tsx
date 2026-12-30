"use client";

import { useEffect, useRef } from "react";
import { Icon, type IconName } from "./icon";

type Props = { icon: IconName; title: string; text: string; keep: string; confirm: string; busy?: boolean; onKeep: () => void; onConfirm: () => void };

/** Asks before something that can't be undone. */
export function ConfirmDialog({ icon, title, text, keep, confirm, busy, onKeep, onConfirm }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);
  const button = "flex-1 rounded-xl py-3 text-[0.9375rem] font-semibold";
  return (
    <dialog ref={dialog} aria-label={title} onClose={onKeep} className="m-auto w-[min(20.375rem,calc(100%-3rem))] rounded-[22px] border border-out/40 bg-sheet p-6 pb-5 text-ink backdrop:bg-black/70">
      <div className="flex flex-col items-center gap-2.5 text-center">
        <span className="text-out">
          <Icon name={icon} size={24} />
        </span>
        <h2 className="font-wonk text-[1.375rem] leading-tight font-semibold">{title}</h2>
        <p className="font-wonk text-sm text-soft italic">{text}</p>
        <div className="flex w-full gap-2.5 pt-2">
          <button type="button" autoFocus onClick={() => dialog.current?.close()} className={`${button} border border-line`}>
            {keep}
          </button>
          <button type="button" disabled={busy} onClick={onConfirm} className={`${button} bg-out text-paper disabled:opacity-60`}>
            {confirm}
          </button>
        </div>
      </div>
    </dialog>
  );
}
