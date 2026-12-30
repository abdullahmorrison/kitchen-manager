/** The small gold line and large title at the top of a tab. */
export function PageHeader({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <header className="flex flex-col gap-0.5">
      <p className="eyebrow text-gold">{eyebrow}</p>
      <h1 className="font-wonk text-[2rem] leading-tight font-semibold">{title}</h1>
    </header>
  );
}
