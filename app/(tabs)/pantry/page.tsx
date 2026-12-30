import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { getDb } from "@/lib/db";
import { listPantry } from "@/lib/pantry";
import { PantryList } from "./pantry-list";

export default function PantryPage() {
  const items = listPantry(getDb());
  if (!items.length) {
    return (
      <>
        <PageHeader eyebrow="Your kitchen" title="Pantry" />
        <EmptyState art="pantry" title="Your pantry is empty" text="What you have at home will be listed here." />
      </>
    );
  }
  return (
    <div className="flex flex-col gap-3.5">
      <PageHeader eyebrow={`Your kitchen · ${items.length} ${items.length === 1 ? "item" : "items"}`} title="Pantry" />
      <PantryList items={items} />
    </div>
  );
}
