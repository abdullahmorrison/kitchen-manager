import { TabBar } from "@/components/tab-bar";
import { door } from "@/lib/doors";

export default function TabsLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <main className="flex flex-1 flex-col px-6 pt-1.5 pb-5">{children}</main>
      {door() !== "guests" && <TabBar />}
    </>
  );
}
