"use client";

import { useState } from "react";
import { Icon, type IconName } from "@/components/icon";
import { Sheet } from "@/components/sheet";
import { uploadPhoto } from "./actions";

/** Make a picture small enough to send and to load quickly. This also leaves out where it was taken. */
async function shrink(file: File) {
  const picture = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, 1600 / Math.max(picture.width, picture.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  canvas.getContext("2d")!.drawImage(picture, 0, 0, canvas.width, canvas.height);
  return new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("No picture"))), "image/jpeg", 0.85));
}

/** Take a photo or choose one. */
export function PhotoSheet({ dish, hasPhoto, onPick, onClose }: { dish: string; hasPhoto: boolean; onPick: (name: string | null) => void; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const use = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setFailed(false);
    try {
      const form = new FormData();
      form.set("photo", await shrink(file), "photo.jpg");
      onPick(await uploadPhoto(form));
    } catch {
      setFailed(true);
      setBusy(false);
    }
  };

  const option = (icon: IconName, title: string, text: string, camera: boolean) => (
    <label className="flex cursor-pointer items-center gap-3.5 border-t border-line py-3 has-focus-visible:outline-2">
      <span className="text-gold">
        <Icon name={icon} size={20} />
      </span>
      <span className="flex flex-col gap-px">
        <span className="font-wonk leading-tight font-semibold">{title}</span>
        <span className="font-wonk text-xs text-muted italic">{text}</span>
      </span>
      <input type="file" accept="image/*" capture={camera ? "environment" : undefined} disabled={busy} className="sr-only" onChange={(e) => use(e.target.files?.[0])} />
    </label>
  );

  return (
    <Sheet eyebrow={dish || "New dish"} title={hasPhoto ? "Change the photo" : "Add a photo"} onClose={onClose}>
      <div>
        {option("camera", "Take a photo", "Snap it when it’s plated", true)}
        {option("image", "Choose from your photos", "Pick one you already have", false)}
      </div>
      <p role="status" className={`font-wonk text-xs italic ${failed ? "text-out" : "text-muted"}`}>
        {busy ? "Adding your photo…" : failed ? "That photo didn’t work. Try another one." : "No photo? It shows as a clean text line on the menu."}
      </p>
      {hasPhoto && (
        <button type="button" disabled={busy} onClick={() => onPick(null)} className="flex items-center justify-center gap-2 pt-1 text-sm font-semibold text-out">
          <Icon name="trash" size={15} />
          Remove the photo
        </button>
      )}
      <button type="button" onClick={onClose} className="pt-3 pb-1 text-sm font-semibold text-soft">
        Cancel
      </button>
    </Sheet>
  );
}
