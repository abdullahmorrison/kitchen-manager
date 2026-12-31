import type { Metadata } from "next";
import { headers } from "next/headers";
import { PageHeader } from "@/components/page-header";
import { SectionTitle } from "@/components/section-title";
import { listAssistants } from "@/lib/assistant/auth";
import { config } from "@/lib/config";
import { getDb } from "@/lib/db";
import { qrCode } from "@/lib/qr";
import { ensureSections } from "@/lib/sections";
import { getSetting } from "@/lib/settings";
import { listTags } from "@/lib/tags";
import { AddWhen } from "./add-when";
import { GuestMode } from "./guest-mode";
import { SettingLink, settingRow, SettingText } from "./rows";
import { Share, type Address } from "./share";

export const metadata: Metadata = { title: "Settings" };

/** "Produce, Bakery, Meat and 6 more" */
function inShort(names: string[]) {
  if (names.length <= 4) return names.join(", ") || "No sections yet";
  return `${names.slice(0, 3).join(", ")} and ${names.length - 3} more`;
}

/** Where the app can be opened, as far as it's known. */
async function shareable(): Promise<Address[]> {
  const { appUrl, guestsUrl } = config();
  // Someone who has the app open on a secure address is on the one to share.
  const asked = await headers();
  const here = asked.get("x-forwarded-proto") === "https" && asked.get("host") ? `https://${asked.get("host")}` : undefined;
  const own = appUrl ?? here;
  return [guestsUrl && { kind: "wifi" as const, url: guestsUrl }, own && { kind: "private" as const, url: own }].flatMap((a) => (a ? [{ ...a, qr: qrCode(a.url) }] : []));
}

export default async function SettingsPage() {
  const { kitchenName, storeName, guestsUrl } = config();
  const db = getDb();
  const addresses = await shareable();
  const guestMode = getSetting(db, "guestMode") === "on";
  const tags = listTags(db);
  const connected = listAssistants(db).length > 0;
  return (
    <div className="flex flex-col gap-3.5">
      <PageHeader eyebrow={kitchenName} title="Settings" />
      {(addresses.length > 0 || guestsUrl) && (
        <section>
          <SectionTitle title="Sharing and guests" />
          {addresses.length > 0 && <Share kitchenName={kitchenName} addresses={addresses} guestMode={guestMode} />}
          {guestsUrl && <GuestMode on={guestMode} />}
        </section>
      )}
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
        <SettingLink href="/settings/assistant" title="Your assistant" text="Claude, Gemini or another one, to ask and tell about your kitchen" status={connected ? "Connected" : undefined} />
      </section>
    </div>
  );
}
