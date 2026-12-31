"use client";

import { useState, useTransition } from "react";
import { primaryButton } from "@/components/bottom-bar";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { CopyButton } from "@/components/copy-button";
import { Icon } from "@/components/icon";
import { disconnectAssistant, getCode } from "../actions";
import { settingRow, SettingText } from "../rows";

/** How to connect an assistant, with the code it asks for. */
export function GetCode({ address }: { address: string }) {
  const [given, setGiven] = useState<{ code: string; minutes: number }>();
  const [busy, start] = useTransition();
  const step = "font-wonk text-sm text-gold italic";
  return (
    <ol className="flex flex-col gap-4 text-[0.9375rem]">
      <li className="flex flex-col gap-2">
        <span className={step}>Step I</span>
        In your assistant’s settings, add a custom connector with this address. Claude keeps them under Connectors, Gemini (on its website) under Connected Apps.
        <span className="flex items-center gap-2 rounded-xl border border-line px-3.5 py-2.5">
          <span className="min-w-0 flex-1 text-sm break-all select-all">{address}</span>
          <CopyButton text={address} label="Copy" className="flex items-center gap-1.5 text-sm font-semibold text-gold" />
        </span>
      </li>
      <li className="flex flex-col gap-2">
        <span className={step}>Step II</span>
        Connect it there. It’ll ask for a code.
        {given && (
          <output className="flex flex-col items-center gap-0.5 rounded-xl border border-gold/35 bg-raised py-3.5">
            <span className="font-wonk text-3xl font-semibold tracking-[0.08em]">
              {given.code.slice(0, 4)} {given.code.slice(4)}
            </span>
            <span className="font-wonk text-xs text-soft italic">Works once, for {given.minutes} minutes</span>
          </output>
        )}
        <button type="button" disabled={busy} onClick={() => start(async () => setGiven(await getCode()))} className={primaryButton}>
          {given ? "Get another code" : "Get a code"}
        </button>
      </li>
    </ol>
  );
}

type Assistant = { id: number; name: string; note: string };

export function Connected({ assistants }: { assistants: Assistant[] }) {
  const [leaving, setLeaving] = useState<Assistant>();
  const [busy, start] = useTransition();
  return (
    <>
      <ul>
        {assistants.map((a) => (
          <li key={a.id} className={settingRow}>
            <SettingText title={a.name} text={a.note} />
            <button type="button" onClick={() => setLeaving(a)} className="flex items-center gap-1.5 py-1 text-sm font-semibold text-out">
              <Icon name="x" size={14} />
              Disconnect
            </button>
          </li>
        ))}
      </ul>
      {leaving && (
        <ConfirmDialog
          icon="x"
          title={`Disconnect ${leaving.name}?`}
          text="It can’t see or change your kitchen until you connect it again."
          keep="Keep it"
          confirm="Disconnect"
          busy={busy}
          onKeep={() => setLeaving(undefined)}
          onConfirm={() =>
            start(async () => {
              await disconnectAssistant(leaving.id);
              setLeaving(undefined);
            })
          }
        />
      )}
    </>
  );
}
