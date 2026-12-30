import { primaryButton } from "@/components/bottom-bar";
import { EmptyState } from "@/components/empty-state";
import { Icon } from "@/components/icon";
import { goldButton, PageHeader } from "@/components/page-header";
import { getDb } from "@/lib/db";
import { listPantry } from "@/lib/pantry";
import { AddItem } from "./add-item";
import { PantryList } from "./pantry-list";

export default function PantryPage() {
  const items = listPantry(getDb());
  if (!items.length) {
    return (
      <>
        <PageHeader eyebrow="Your kitchen" title="Pantry" />
        <EmptyState art="pantry" title="Your pantry is empty" text="Add what you have at home, and it’ll be listed here.">
          <AddItem className={`${primaryButton} px-6.5`}>
            <Icon name="plus" size={17} />
            Add your first item
          </AddItem>
        </EmptyState>
      </>
    );
  }
  return (
    <div className="flex flex-col gap-3.5">
      <PageHeader eyebrow={`Your kitchen · ${items.length} ${items.length === 1 ? "item" : "items"}`} title="Pantry">
        <AddItem label="Add to pantry" className={goldButton}>
          <Icon name="plus" size={16} />
        </AddItem>
      </PageHeader>
      <PantryList items={items} />
    </div>
  );
}
