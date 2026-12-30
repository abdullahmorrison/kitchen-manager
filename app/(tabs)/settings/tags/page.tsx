import type { Metadata } from "next";
import { getDb } from "@/lib/db";
import { listTags } from "@/lib/tags";
import { SettingsPageHeader } from "../rows";
import { TagList } from "./tag-list";

export const metadata: Metadata = { title: "Tags" };

export default function TagsPage() {
  return (
    <div className="flex flex-col gap-3.5">
      <SettingsPageHeader eyebrow="Menu" title="Tags">
        Tags show up as filters on your Menu. Add them here, or right from a dish with “+ Tag”.
      </SettingsPageHeader>
      <TagList tags={listTags(getDb())} />
      <p className="font-wonk text-xs text-muted italic">Deleting a tag only removes the label. Your dishes stay on the menu.</p>
    </div>
  );
}
