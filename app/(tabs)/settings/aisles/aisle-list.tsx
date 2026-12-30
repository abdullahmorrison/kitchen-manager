"use client";

import { useOptimistic, useRef, useState, useTransition, type KeyboardEvent, type PointerEvent } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Icon } from "@/components/icon";
import { createSection, removeSection, saveSectionName, saveSectionOrder } from "../actions";
import { NameForm } from "../name-form";

type Section = { id: number; name: string; items: number };

function moved<T>(list: T[], from: number, to: number) {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

/** The store's sections, dragged by their grip or moved with the arrow keys on it. */
export function AisleList({ sections }: { sections: Section[] }) {
  /** The order that was asked for, until it's saved. */
  const [asked, ask] = useOptimistic(sections);
  /** The order while dragging. */
  const [order, setOrder] = useState<Section[]>();
  const [drag, setDrag] = useState<{ id: number; offset: number }>();
  const start = useRef({ y: 0, index: 0, height: 1, from: [] as Section[] });
  const [editing, setEditing] = useState<number | "new">();
  const [deleting, setDeleting] = useState<Section>();
  const [problem, setProblem] = useState<string>();
  const [busy, begin] = useTransition();
  const shown = order ?? asked;

  const save = (work: () => Promise<string | undefined>) =>
    begin(async () => {
      const wrong = await work();
      setProblem(wrong);
      if (!wrong) stop();
    });
  const stop = () => {
    setProblem(undefined);
    setEditing(undefined);
    setDeleting(undefined);
  };
  const saveOrder = (next: Section[]) => {
    setOrder(undefined);
    save(() => {
      ask(next);
      return saveSectionOrder(next.map((s) => s.id));
    });
  };

  const pick = (e: PointerEvent<HTMLButtonElement>, index: number) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    start.current = { y: e.clientY, index, height: e.currentTarget.closest("li")!.offsetHeight, from: shown };
    setDrag({ id: shown[index].id, offset: 0 });
  };
  const move = (e: PointerEvent) => {
    if (!drag) return;
    const { y, index, height, from } = start.current;
    const distance = e.clientY - y;
    const to = Math.min(from.length - 1, Math.max(0, index + Math.round(distance / height)));
    setOrder(moved(from, index, to));
    // How far the row is from the place it now has.
    setDrag({ id: drag.id, offset: distance - (to - index) * height });
  };
  const drop = () => {
    if (!drag) return;
    setDrag(undefined);
    if (shown.some((s, i) => s.id !== start.current.from[i].id)) saveOrder(shown);
    else setOrder(undefined);
  };
  const cancel = () => {
    setDrag(undefined);
    setOrder(undefined);
  };
  const step = (e: KeyboardEvent, index: number) => {
    const to = index + (e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0);
    if (to === index || to < 0 || to >= shown.length) return;
    e.preventDefault();
    saveOrder(moved(shown, index, to));
  };

  return (
    <>
      <ol className="flex flex-col">
        {shown.map((section, index) => {
          const held = drag?.id === section.id;
          if (editing === section.id) {
            return (
              <li key={section.id} className="border-b border-line">
                <NameForm label="Section name" name={section.name} busy={busy} onSave={(name) => save(() => saveSectionName(section.id, name))} onCancel={stop}>
                  <button type="button" aria-label={`Delete ${section.name}`} onClick={() => (section.items ? setDeleting(section) : save(() => removeSection(section.id)))} className="p-1 text-out">
                    <Icon name="trash" size={15} />
                  </button>
                </NameForm>
              </li>
            );
          }
          return (
            <li key={section.id} style={held ? { transform: `translateY(${drag.offset}px)` } : undefined} className={`flex items-center gap-3 border ${held ? "relative z-10 -mx-3 rounded-xl border-gold/50 bg-raised px-3 shadow-lg shadow-black/50" : "border-transparent border-b-line"}`}>
              <span className="font-wonk w-4.5 text-sm text-muted italic">{index + 1}</span>
              <button type="button" onClick={() => setEditing(section.id)} aria-label={`Change ${section.name}`} className="font-wonk flex-1 py-2.5 text-left leading-tight font-semibold">
                {section.name}
              </button>
              <button type="button" aria-label={`Move ${section.name}`} onPointerDown={(e) => pick(e, index)} onPointerMove={move} onPointerUp={drop} onPointerCancel={cancel} onKeyDown={(e) => step(e, index)} className={`-mr-3 cursor-grab touch-none px-3 py-2.5 ${held ? "text-gold" : "text-muted"}`}>
                <Icon name="grip" size={18} />
              </button>
            </li>
          );
        })}
      </ol>
      {problem && (
        <p role="alert" className="font-wonk text-sm text-out italic">
          {problem}
        </p>
      )}
      {editing === "new" ? (
        <NameForm label="New section" busy={busy} onSave={(name) => save(() => createSection(name))} onCancel={stop} />
      ) : (
        <button type="button" onClick={() => setEditing("new")} className="flex items-center gap-2 self-start text-sm font-semibold text-gold">
          <Icon name="plus" size={15} />
          Add a section
        </button>
      )}
      {deleting && (
        <ConfirmDialog
          icon="trash"
          title={`Delete ${deleting.name}?`}
          text={`${deleting.items === 1 ? "One thing is" : `${deleting.items} things are`} bought there. They’ll be under Other until you pick a new section.`}
          keep="Keep it"
          confirm="Delete"
          busy={busy}
          onKeep={() => setDeleting(undefined)}
          onConfirm={() => save(() => removeSection(deleting.id))}
        />
      )}
    </>
  );
}
