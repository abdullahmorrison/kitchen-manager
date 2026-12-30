import type { Metadata } from "next";
import { SectionTitle } from "@/components/section-title";
import { listAssistants } from "@/lib/assistant/auth";
import { config } from "@/lib/config";
import { dayOf } from "@/lib/dates";
import { getDb } from "@/lib/db";
import { SettingsPageHeader } from "../rows";
import { Connected, GetCode } from "./connect";

export const metadata: Metadata = { title: "Your assistant" };

const lastUsed = (at: number, today: string) => {
  const day = new Date(at);
  return dayOf(day) === today ? "Used today" : `Last used ${day.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
};

export default function AssistantPage() {
  const { assistantUrl } = config();
  const today = dayOf(new Date());
  const assistants = listAssistants(getDb()).map(({ id, name, usedAt }) => ({ id, name, note: lastUsed(usedAt, today) }));
  return (
    <div className="flex flex-col gap-4">
      <SettingsPageHeader eyebrow="Assistant" title="Your assistant">
        Tell it what you bought, what ran out or what you cooked, and it’s changed here.
      </SettingsPageHeader>
      {assistants.length > 0 && (
        <section>
          <SectionTitle title="Connected" />
          <Connected assistants={assistants} />
        </section>
      )}
      <section className="flex flex-col gap-3.5">
        <SectionTitle title="Connect" />
        {assistantUrl ? <GetCode address={`${assistantUrl}/mcp`} /> : <p className="font-wonk text-sm text-soft italic">This isn’t set up yet. An assistant needs its own address to reach your kitchen.</p>}
      </section>
    </div>
  );
}
