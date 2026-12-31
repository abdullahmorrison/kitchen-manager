/** An on/off switch. Put it in a label that says what it's for, or give the label its id. */
export function Toggle({ id, checked, disabled, onChange }: { id?: string; checked: boolean; disabled?: boolean; onChange: (checked: boolean) => void }) {
  return (
    <span className={`flex h-7 w-11.5 shrink-0 rounded-full p-0.75 transition-colors has-focus-visible:outline-2 ${checked ? "bg-gold" : "bg-line"}`}>
      <input id={id} type="checkbox" role="switch" className="sr-only" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span className={`size-5.5 rounded-full transition-transform ${checked ? "translate-x-4.5 bg-paper" : "bg-muted"}`} />
    </span>
  );
}
