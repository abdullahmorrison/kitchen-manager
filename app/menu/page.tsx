import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { config } from "@/lib/config";

export default function MenuPage() {
  return (
    <>
      <PageHeader eyebrow="Your menu" title={config().kitchenName} />
      <EmptyState art="menu" title="Nothing on the menu yet" text="Add your first dish and it’ll be here, ready whenever you are." />
    </>
  );
}
