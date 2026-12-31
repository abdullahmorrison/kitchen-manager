"use client";

import { useState, useTransition } from "react";
import { primaryButton } from "@/components/bottom-bar";
import { Choices, Segmented, Stepper, TextField } from "@/components/fields";
import { Icon } from "@/components/icon";
import { Scanner } from "@/components/scanner";
import { Sheet } from "@/components/sheet";
import { StatePicker } from "@/components/state-picker";
import type { Place, State } from "@/db/schema";
import { knownFood } from "@/lib/foods";
import type { PantryItem } from "@/lib/pantry";
import { PLACE_LABELS } from "@/lib/places";
import { lookUp, remove, saveItem } from "./actions";

const PLACE_OPTIONS = Object.entries(PLACE_LABELS).map(([value, label]) => ({ value: value as Place, label }));

/** Add something to the pantry, or change the item it's given. */
export function ItemSheet({ item, onClose }: { item?: PantryItem; onClose: () => void }) {
  const [name, setName] = useState(item?.name ?? "");
  // Until they're picked, where it lives and how it's tracked follow the name.
  const [place, setPlace] = useState(item?.place);
  const [counted, setCounted] = useState(item && item.count !== null);
  const [count, setCount] = useState(String(item?.count ?? 1));
  const [state, setState] = useState<State>(item?.state ?? "have");
  const [useBy, setUseBy] = useState(item?.useBy ?? "");
  const [problem, setProblem] = useState<string>();
  const [saving, startSaving] = useTransition();
  const [scanning, setScanning] = useState(false);
  const [scanned, setScanned] = useState<{ text: string; code?: string; note: string }>();
  const [added, setAdded] = useState<{ name: string; text: string }>();

  const known = knownFood(name);
  const lives = place ?? known?.place ?? "shelf";
  const counting = counted ?? known?.counted ?? false;

  const save = () =>
    startSaving(async () => {
      const wrong = await saveItem(item?.id, { name, place: lives, amount: counting ? { count: Number(count) || 0 } : { state }, useBy: useBy || null }, scanned?.code);
      if (wrong) return setProblem(wrong);
      if (!scanned) return onClose();
      // There's usually more in the bag, so on to the next one.
      setAdded({ name: name.trim(), text: scanned.text });
      scanNext();
    });

  const scanNext = () => {
    setName("");
    setPlace(undefined);
    setCounted(undefined);
    setCount("1");
    setState("have");
    setUseBy("");
    setScanned(undefined);
    setProblem(undefined);
    setScanning(true);
  };

  const onCode = (text: string, format: string) =>
    startSaving(async () => {
      const found = await lookUp(text, format);
      if (typeof found === "string") return setProblem(found);
      setName(found.name);
      setPlace(found.place);
      setScanned({ ...found, text });
      setProblem(undefined);
      setAdded(undefined);
      setScanning(false);
    });

  const nameField = <TextField label="Name" required maxLength={80} autoFocus={!item && !scanned?.code} autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} aside={item && <span className="text-muted"><Icon name="pencil" size={15} /></span>} />;
  const placeField = <Choices label="Where it lives" options={PLACE_OPTIONS} value={lives} onPick={setPlace} />;
  const amount = counting ? <Stepper label="How many" value={count} onChange={setCount} /> : <StatePicker name="How much" state={state} onPick={setState} />;

  const wrong = problem && (
    <p role="alert" className="font-wonk text-sm text-out italic">
      {problem}
    </p>
  );

  if (scanning)
    return (
      <Sheet eyebrow="Add to pantry" title="Scan it" onClose={onClose}>
        <Scanner done={added?.text} onCode={onCode} />
        {wrong || (
          <p role="status" className="font-wonk text-sm text-soft italic">
            {saving ? "Looking it up…" : added ? `Added ${added.name}. Scan the next one.` : "Point the camera at the barcode or QR code."}
          </p>
        )}
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => {
              setScanning(false);
              setProblem(undefined);
            }}
            className="flex flex-1 items-center justify-center gap-2 rounded-[14px] border border-line py-3.5 font-semibold"
          >
            <Icon name="type" size={16} />
            Type it
          </button>
          {added && (
            <button type="button" onClick={onClose} className={primaryButton}>
              Done
            </button>
          )}
        </div>
      </Sheet>
    );

  return (
    <Sheet eyebrow={item ? `In your pantry · ${PLACE_LABELS[item.place]}` : "Your kitchen"} title={item ? item.name : "Add to pantry"} onClose={onClose}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        {!item && (
          <button type="button" onClick={scanNext} className="flex items-center justify-center gap-2 rounded-[14px] border border-gold/50 py-3 font-semibold text-gold">
            <Icon name="barcode" size={18} />
            {scanned ? "Scan again" : "Scan a barcode"}
          </button>
        )}
        {scanned && <p className="font-wonk text-sm text-soft italic">{scanned.note}</p>}
        {!item && nameField}
        {!item && placeField}
        <div className="flex flex-col gap-2">
          <span className="eyebrow text-gold">How you track it</span>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Segmented label="How you track it" options={[{ value: "count", label: "Count it" }, { value: "state", label: "Have, low or out" }]} value={counting ? "count" : "state"} onPick={(v) => setCounted(v === "count")} />
            {amount}
          </div>
        </div>
        {item && placeField}
        {item && nameField}
        <TextField label="Use by · optional" type="date" value={useBy} onChange={(e) => setUseBy(e.target.value)} />
        {wrong}
        <button type="submit" disabled={saving || !name.trim()} className={primaryButton}>
          <Icon name={item ? "check" : "plus"} size={17} />
          {item ? "Save" : "Add to pantry"}
        </button>
        {item && (
          <button
            type="button"
            disabled={saving}
            onClick={() =>
              startSaving(async () => {
                await remove(item.id);
                onClose();
              })
            }
            className="flex items-center justify-center gap-2 pt-2 pb-1 text-sm font-semibold text-out"
          >
            <Icon name="trash" size={15} />
            Remove from pantry
          </button>
        )}
      </form>
    </Sheet>
  );
}
