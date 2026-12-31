import type { Metadata } from "next";
import { config } from "@/lib/config";
import { getDb } from "@/lib/db";
import { countedSections, ensureSections } from "@/lib/sections";
import { SettingsPageHeader } from "../rows";
import { AisleList } from "./aisle-list";

export const metadata: Metadata = { title: "Aisle order" };

export default function AislesPage() {
  const db = getDb();
  ensureSections(db);
  return (
    <div className="flex flex-col gap-3.5">
      <SettingsPageHeader eyebrow={`Shopping · ${config().storeName}`} title="Aisle order">
        Drag to match how you walk the store. Your Shopping list follows this order. Tap a name to change it.
      </SettingsPageHeader>
      <AisleList sections={countedSections(db)} />
    </div>
  );
}
