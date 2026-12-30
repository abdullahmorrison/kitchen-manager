import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { Icon } from "@/components/icon";
import { config } from "@/lib/config";
import { getDb } from "@/lib/db";
import { listShopping } from "@/lib/shopping";
import { ShoppingList } from "./shopping-list";

export default function ShoppingPage() {
  return (
    <ShoppingList entries={listShopping(getDb())} storeName={config().storeName}>
      <EmptyState art="shop" title="All stocked up" text="Nothing’s low or out. Anything that runs low lands here on its own.">
        <Link href="/menu" className="flex items-center gap-2 rounded-[14px] bg-gold px-6.5 py-3.5 font-semibold text-paper">
          <Icon name="utensils" size={17} />
          Browse the menu
        </Link>
      </EmptyState>
    </ShoppingList>
  );
}
