"use client";

import { useState } from "react";
import { primaryButton } from "@/components/bottom-bar";
import { CopyButton } from "@/components/copy-button";
import { Segmented } from "@/components/fields";
import { Icon } from "@/components/icon";
import { Sheet } from "@/components/sheet";
import type { Qr } from "@/lib/qr";
import { settingRow, SettingText } from "./rows";

export type Address = { kind: "wifi" | "private"; url: string; qr: Qr };

const NOTES = {
  wifi: "Works for anyone on your home Wi-Fi. They can look at the menu, and nothing else.",
  private: "Works on your own devices, at home or away. It’s the whole app.",
};

/** Opens a QR code for the app. */
export function Share({ kitchenName, addresses, guestMode }: { kitchenName: string; addresses: Address[]; guestMode: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={settingRow}>
        <SettingText title="Share the app" text="Show a QR code anyone at home can scan" />
        <span className="text-gold">
          <Icon name="qr" size={18} />
        </span>
      </button>
      {open && <ShareSheet kitchenName={kitchenName} addresses={addresses} guestMode={guestMode} onClose={() => setOpen(false)} />}
    </>
  );
}

function ShareSheet({ kitchenName, addresses, guestMode, onClose }: { kitchenName: string; addresses: Address[]; guestMode: boolean; onClose: () => void }) {
  // Open on the one that works right now.
  const [kind, setKind] = useState((addresses.find((a) => a.kind === "private" || guestMode) ?? addresses[0]).kind);
  const { url, qr } = addresses.find((a) => a.kind === kind)!;
  return (
    <Sheet eyebrow="Share the app" title={`Scan to open ${kitchenName}`} centered onClose={onClose}>
      <QrPicture qr={qr} letter={kitchenName.charAt(0).toUpperCase()} />
      <div className="flex flex-col items-center gap-2.5 text-center">
        {addresses.length > 1 && <Segmented label="Address" options={[{ value: "wifi", label: "Home Wi-Fi" }, { value: "private", label: "Tailscale" }]} value={kind} onPick={setKind} />}
        <p className="text-[0.9375rem] font-medium break-all select-all">{url}</p>
        <p className="font-wonk text-xs text-muted italic">{NOTES[kind]}</p>
        {kind === "wifi" && !guestMode && <p className="font-wonk text-[0.8125rem] text-out italic">Turn on Guest mode first, or they’ll find it closed.</p>}
      </div>
      <div className="flex gap-3">
        <CopyButton text={url} label="Copy link" className="flex flex-1 items-center justify-center gap-2 rounded-[14px] border border-line py-3.5 font-semibold" />
        <button type="button" onClick={onClose} className={primaryButton}>
          Done
        </button>
      </div>
    </Sheet>
  );
}

function QrPicture({ qr: { path, size, corners }, letter }: { qr: Qr; letter: string }) {
  const middle = size / 2, half = size * 0.1;
  return (
    <svg role="img" aria-label="QR code" viewBox={`-2 -2 ${size + 4} ${size + 4}`} className="w-56 self-center rounded-[18px] border-2 border-gold bg-ink text-paper">
      <path d={path} fill="currentColor" shapeRendering="crispEdges" />
      {corners.map(([x, y]) => (
        <g key={`${x} ${y}`}>
          <rect x={x + 0.5} y={y + 0.5} width={6} height={6} rx={1} fill="none" stroke="currentColor" />
          <rect x={x + 2} y={y + 2} width={3} height={3} rx={0.6} fill="currentColor" />
        </g>
      ))}
      <rect x={middle - half} y={middle - half} width={half * 2} height={half * 2} rx={half * 0.4} fill="currentColor" />
      <text x={middle} y={middle + half * 0.5} textAnchor="middle" fontSize={half * 1.4} className="font-wonk fill-gold font-semibold">
        {letter}
      </text>
    </svg>
  );
}
