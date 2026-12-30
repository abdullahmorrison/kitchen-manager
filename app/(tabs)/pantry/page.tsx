import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";

export default function PantryPage() {
  return (
    <>
      <PageHeader eyebrow="Your kitchen" title="Pantry" />
      <EmptyState art="pantry" title="Your pantry is empty" text="What you have at home will be listed here." />
    </>
  );
}
