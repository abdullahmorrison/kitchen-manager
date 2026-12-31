import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { SectionTitle } from "@/components/section-title";
import { config } from "@/lib/config";
import { getDb } from "@/lib/db";
import { listTags } from "@/lib/tags";
import { SettingLink } from "./rows";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  const tags = listTags(getDb());
  return (
    <div className="flex flex-col gap-3.5">
      <PageHeader eyebrow={config().kitchenName} title="Settings" />
      <section>
        <SectionTitle title="Menu" />
        <SettingLink href="/settings/tags" title="Manage tags" text={tags.map((t) => t.name).join(", ") || "None yet"} />
      </section>
    </div>
  );
}
