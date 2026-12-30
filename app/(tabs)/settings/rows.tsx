import Link from "next/link";
import type { ReactNode } from "react";
import { roundButton } from "@/components/bottom-bar";
import { Icon } from "@/components/icon";

/** A setting: what it is, a few words about it, and what changes it on the right. */
export function SettingText({ title, text }: { title: string; text: string }) {
  return (
    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span className="font-wonk leading-tight font-semibold tracking-[-0.01em]">{title}</span>
      <span className="font-wonk text-xs text-muted italic">{text}</span>
    </span>
  );
}

export const settingRow = "flex w-full items-center gap-2 border-b border-line py-3 text-left last:border-0";

export function SettingLink({ href, title, text, status }: { href: string; title: string; text: string; status?: string }) {
  return (
    <Link href={href} className={settingRow}>
      <SettingText title={title} text={text} />
      {status && (
        <span className="flex items-center gap-1.5 text-xs font-semibold text-gold">
          <span className="size-1.5 rounded-full bg-current" />
          {status}
        </span>
      )}
      <span className="text-muted">
        <Icon name="chevron-right" size={16} />
      </span>
    </Link>
  );
}

/** The top of a page inside Settings. */
export function SettingsPageHeader({ eyebrow, title, children }: { eyebrow: string; title: string; children: ReactNode }) {
  return (
    <header className="flex flex-col gap-1">
      <Link href="/settings" aria-label="Back to Settings" className={`${roundButton} mb-2`}>
        <Icon name="chevron-left" size={16} />
      </Link>
      <p className="eyebrow text-gold">{eyebrow}</p>
      <h1 className="font-wonk text-[2rem] leading-tight font-semibold">{title}</h1>
      <p className="font-wonk text-[0.8125rem] text-soft italic">{children}</p>
    </header>
  );
}
