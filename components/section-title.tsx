/** A small gold heading with a line running to an optional note on the right. */
export function SectionTitle({ title, note, noteClass = "text-soft" }: { title: string; note?: string; noteClass?: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <h2 className="eyebrow text-gold">{title}</h2>
      <span className="h-px flex-1 bg-line" />
      {note && <p className={`font-wonk text-xs italic ${noteClass}`}>{note}</p>}
    </div>
  );
}
