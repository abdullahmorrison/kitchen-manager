"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./icon";

const TABS: { href: string; label: string; icon: IconName }[] = [
  { href: "/menu", label: "Menu", icon: "utensils" },
  { href: "/pantry", label: "Pantry", icon: "jar" },
  { href: "/shopping", label: "Shopping", icon: "cart" },
  { href: "/settings", label: "Settings", icon: "gear" },
];

export function TabBar() {
  const pathname = usePathname();
  return (
    <nav className="sticky bottom-0 flex justify-between border-t border-gold/35 bg-bar px-6.5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      {TABS.map(({ href, label, icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`flex h-12 w-16 flex-col items-center gap-1.25 ${active ? "text-gold" : "text-muted"}`}>
            <Icon name={icon} size={21} />
            <span className="text-[0.5625rem] font-semibold tracking-[0.14em] uppercase">{label}</span>
            {active && <span className="size-1 rounded-full bg-current" />}
          </Link>
        );
      })}
    </nav>
  );
}
