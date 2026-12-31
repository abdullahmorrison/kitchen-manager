import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { SectionTitle } from "@/components/section-title";
import { listAssistants } from "@/lib/assistant/auth";
import { config } from "@/lib/config";
import { getDb } from "@/lib/db";
import { ensureSections } from "@/lib/sections";
import { getSetting } from "@/lib/settings";
import { listTags } from "@/lib/tags";
import { AddWhen } from "./add-when";
import { SettingLink, settingRow, SettingText } from "./rows";

export const metadata: Metadata = { title: "Settings" };

/** "Produce, Bakery, Meat and 6 more" */
function inShort(names: string[]) {
  if (names.length <= 4) return names.join(", ") || "No sections yet";
  return `${names.slice(0, 3).join(", ")} and ${names.length - 3} more`;
}

export default function SettingsPage() {
  const { kitchenName, storeName } = config();
  const db = getDb();
  const tags = listTags(db);
  const connected = listAssistants(db).length > 0;
  return (
    <div className="flex flex-col gap-3.5">
      <PageHeader eyebrow={kitchenName} title="Settings" />
      <section>
        <SectionTitle title="Menu" />
        <SettingLink href="/settings/tags" title="Manage tags" text={tags.map((t) => t.name).join(", ") || "None yet"} />
      </section>
      <section>
        <SectionTitle title="Shopping" />
        <SettingLink href="/settings/aisles" title="Store aisle order" text={`${storeName} · ${inShort(ensureSections(db).map((s) => s.name))}`} />
        <AddWhen value={getSetting(db, "addWhen")} />
        <div className={settingRow}>
          <SettingText title="Low is worked out from your menu" text="Something is low when what’s left isn’t enough for one of your dishes." />
        </div>
      </section>
      <section>
        <SectionTitle title="Assistant" />
        <SettingLink href="/settings/assistant" title="Claude" text="Ask Claude about your kitchen, or have it make changes" status={connected ? "Connected" : undefined} />
      </section>
    </div>
  );
}
