"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Catches up when the app comes back on screen, as someone else may have changed the kitchen in the meantime. */
export function RefreshOnReturn() {
  const router = useRouter();
  useEffect(() => {
    const refresh = () => document.visibilityState === "visible" && router.refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [router]);
  return null;
}
