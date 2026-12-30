"use client";

import { useEffect, useRef, useState } from "react";

type Detector = { detect(from: HTMLVideoElement): Promise<{ rawValue: string; format: string }[]> };

const FORMATS = ["ean_13", "ean_8", "upc_a", "upc_e", "qr_code", "data_matrix"] as const;
const OFTEN = 120; // milliseconds
/** How many looks without a code until it can be scanned again. */
const AWAY = 10;

/** The phone's own scanner where it has one, as on Android. Elsewhere one that comes with the app. */
async function makeDetector(): Promise<Detector> {
  const Own = (window as { BarcodeDetector?: { new (options: object): Detector; getSupportedFormats(): Promise<string[]> } }).BarcodeDetector;
  if (Own) {
    const reads = await Own.getSupportedFormats().catch((): string[] => []);
    if (reads.includes("ean_13") && reads.includes("qr_code")) return new Own({ formats: FORMATS.filter((f) => reads.includes(f)) });
  }
  const { BarcodeDetector, prepareZXingModule } = await import("barcode-detector/ponyfill");
  const wasm = new URL("zxing-wasm/reader/zxing_reader.wasm", import.meta.url).href;
  prepareZXingModule({ overrides: { locateFile: () => wasm } });
  return new BarcodeDetector({ formats: [...FORMATS] });
}

function whyNot(error: unknown) {
  const name = error instanceof Error ? error.name : "";
  if (name === "NotAllowedError") return "The camera is turned off for this app. Allow it in your browser’s settings for this site, then try again.";
  if (name === "NotFoundError") return "There’s no camera here.";
  return "The camera didn’t start. Close other apps that use it, then try again.";
}

/** Shows the camera and tells about each code it sees, once until it's out of view. `done` was just dealt with and may still be there. */
export function Scanner({ done = "", onCode }: { done?: string; onCode: (text: string, format: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const told = useRef(onCode);
  const first = useRef(done);
  const [problem, setProblem] = useState<string>();
  useEffect(() => {
    told.current = onCode;
  });

  useEffect(() => {
    let gone = false;
    let stream: MediaStream | undefined;
    let timer: ReturnType<typeof setTimeout>;
    let last = first.current;
    let misses = 0;
    const start = async () => {
      if (!navigator.mediaDevices) return setProblem("The camera only works on the app’s secure address, the one that starts with https.");
      try {
        const [camera, detector] = await Promise.all([navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } } }), makeDetector()]);
        stream = camera;
        if (gone) return stop();
        const view = video.current!;
        view.srcObject = camera;
        await view.play();
        const look = async () => {
          const [seen] = view.readyState >= 2 ? await detector.detect(view).catch(() => []) : [];
          if (gone) return;
          misses = seen ? 0 : misses + 1;
          if (misses > AWAY) last = "";
          if (seen && seen.rawValue !== last) {
            last = seen.rawValue;
            navigator.vibrate?.(60);
            told.current(seen.rawValue, seen.format);
          }
          timer = setTimeout(look, OFTEN);
        };
        look();
      } catch (error) {
        stop();
        if (!gone) setProblem(whyNot(error));
      }
    };
    const stop = () => stream?.getTracks().forEach((track) => track.stop());
    start();
    return () => {
      gone = true;
      clearTimeout(timer);
      stop();
    };
  }, []);

  if (problem)
    return (
      <p role="alert" className="font-wonk rounded-2xl border border-line px-5 py-8 text-center text-sm text-soft italic">
        {problem}
      </p>
    );
  return (
    <div className="relative aspect-4/3 overflow-hidden rounded-2xl bg-black">
      <video ref={video} muted playsInline aria-label="Camera" className="size-full object-cover" />
      <span aria-hidden className="absolute inset-x-[12%] inset-y-[22%] rounded-xl border-2 border-gold shadow-[0_0_0_999px_rgb(0_0_0/0.35)]" />
    </div>
  );
}
