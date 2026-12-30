import { PageHeader } from "@/components/page-header";
import { config } from "@/lib/config";

export default function SettingsPage() {
  return <PageHeader eyebrow={config().kitchenName} title="Settings" />;
}
