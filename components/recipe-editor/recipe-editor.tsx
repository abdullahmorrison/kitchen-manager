"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { BottomBar, primaryButton, roundButton } from "@/components/bottom-bar";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Stepper } from "@/components/fields";
import { Icon } from "@/components/icon";
import { Photo } from "@/components/photo";
import { SectionTitle } from "@/components/section-title";
import { COURSES } from "@/db/schema";
import { keyOf } from "@/lib/names";
import { draftIngredient, suggestDescription, type Draft, type DraftIngredient, type DraftStep } from "@/lib/draft";
import { roman } from "@/lib/roman";
import { deleteDish, save } from "./actions";
import { AddLine } from "./add-line";
import { IngredientSheet } from "./ingredient-sheet";
import { PhotoSheet } from "./photo-sheet";
import { StepSheet } from "./step-sheet";

type Props = {
  title: string;
  draft: Draft;
  /** The dish being changed. Without one, this is a new dish. */
  id?: number;
  /** Where Back goes: a page, or whatever put this on screen. */
  back: string | (() => void);
  /** Everything the kitchen knows by name, and whether it's at home. */
  known: { name: string; atHome: boolean }[];
};

type Open = { ingredient: DraftIngredient } | { step: DraftStep } | "photo" | "delete" | "leave";

export function RecipeEditor({ title, draft: before, id, back, known }: Props) {
  const router = useRouter();
  const [draft, setDraft] = useState(before);
  // A group can be empty for a while, so they're kept apart from the ingredients.
  const [groups, setGroups] = useState(() => [...new Set(before.ingredients.flatMap((i) => i.group ?? []))]);
  const [open, setOpen] = useState<Open>();
  const [saving, startSaving] = useTransition();
  const nextKey = useRef(0);
  const newKey = () => `new-${nextKey.current++}`;

  const change = (part: Partial<Draft>) => setDraft((d) => ({ ...d, ...part }));
  const leave = () => (typeof back === "string" ? router.push(back) : back());
  const close = () => setOpen(undefined);
  const { ingredients, steps } = draft;
  const atHome = new Set(known.filter((k) => k.atHome).map((k) => keyOf(k.name)));
  const suggestion = suggestDescription(ingredients);
  const ready = draft.name.trim() && draft.course && ingredients.length > 0 && draft.minutes > 0 && draft.servings > 0;

  const addIngredients = (lines: string[]) => setDraft((d) => ({ ...d, ingredients: [...d.ingredients, ...lines.map((l) => draftIngredient(l, newKey(), groups.at(-1) ?? null)).filter((i) => i.name)] }));
  const addGroup = ([name]: string[]) => !groups.includes(name) && setGroups([...groups, name]);
  const replaceStep = (step: DraftStep, text: string) => change({ steps: steps.map((s) => (s.key === step.key && s.text !== text ? { key: s.key, text } : s)) });
  const moveStep = (step: DraftStep, by: number) => {
    const from = steps.indexOf(step);
    change({ steps: steps.with(from, steps[from + by]).with(from + by, step) });
  };

  return (
    <>
      <main className="flex flex-1 flex-col gap-3 px-6 pt-1.5 pb-6">
        <header className="flex items-center gap-3">
          <button type="button" aria-label="Back" onClick={() => (draft === before ? leave() : setOpen("leave"))} className={roundButton}>
            <Icon name="chevron-left" size={15} />
          </button>
          <h1 className="eyebrow flex-1 text-gold">{title}</h1>
          {id !== undefined && (
            <button type="button" onClick={() => setOpen("delete")} className="flex items-center gap-1.25 text-[0.8125rem] font-semibold text-out">
              <Icon name="trash" size={14} />
              Delete
            </button>
          )}
        </header>

        {draft.photo ? (
          <div className="relative">
            <Photo name={draft.photo} className="h-26 w-full rounded-2xl" />
            <button type="button" onClick={() => setOpen("photo")} className="absolute right-2.5 bottom-2.5 flex items-center gap-1.5 rounded-full bg-paper/85 py-1.5 pr-3 pl-2.5 text-xs font-semibold">
              <Icon name="camera" size={13} />
              Change photo
            </button>
          </div>
        ) : (
          <button type="button" onClick={() => setOpen("photo")} className="font-wonk flex h-18 items-center justify-center gap-2 rounded-2xl border border-dashed border-[#4a453e] text-sm text-soft italic">
            <Icon name="camera" size={18} />
            Add a photo
          </button>
        )}

        <label className="flex items-center gap-2 border-b border-line pb-1.5 focus-within:border-gold">
          <input aria-label="Dish name" placeholder="Dish name" maxLength={120} autoComplete="off" value={draft.name} onChange={(e) => change({ name: e.target.value })} className="font-wonk min-w-0 flex-1 bg-transparent text-2xl leading-tight font-semibold outline-none placeholder:font-normal placeholder:text-muted placeholder:italic" />
          <span className="text-muted">
            <Icon name="pencil" size={14} />
          </span>
        </label>
        <div className="flex flex-col gap-1 border-b border-line pb-1.5 focus-within:border-gold">
          <textarea aria-label="Description" placeholder={suggestion || "A short line for the menu. I’ll suggest one once you add ingredients."} rows={2} maxLength={300} value={draft.description} onChange={(e) => change({ description: e.target.value.replace(/\n/g, " ") })} className="font-wonk field-sizing-content resize-none bg-transparent text-sm leading-[1.36] italic outline-none placeholder:text-muted" />
          {!draft.description && suggestion && (
            <button type="button" onClick={() => change({ description: suggestion })} className="font-wonk self-end text-[0.6875rem] text-gold italic">
              Suggested · tap to use
            </button>
          )}
        </div>

        <div role="radiogroup" aria-label="Section of the menu" className="flex gap-4 text-[0.8125rem] capitalize">
          {COURSES.map((c) => (
            <button key={c} type="button" role="radio" aria-checked={c === draft.course} onClick={() => change({ course: c })} className={`flex flex-col gap-1 capitalize ${c === draft.course ? "font-semibold" : "font-medium text-muted"}`}>
              {c}
              <span className={`h-0.5 w-5 ${c === draft.course ? "bg-gold" : ""}`} />
            </button>
          ))}
        </div>
        <div className="flex gap-6">
          <Measure title="Minutes">
            <Stepper label="Minutes" by={5} value={String(draft.minutes || "")} onChange={(v) => change({ minutes: Math.round(Number(v)) || 0 })} />
          </Measure>
          <Measure title="Serves">
            <Stepper label="Serves" value={String(draft.servings || "")} onChange={(v) => change({ servings: Math.round(Number(v)) || 0 })} />
          </Measure>
        </div>

        <SectionTitle title="Ingredients" />
        <div className="flex flex-col gap-1.25">
          {[null, ...groups].map((group) => {
            const list = ingredients.filter((i) => i.group === group);
            if (group === null && !list.length) return null;
            return (
              <section key={group ?? ""} className="flex flex-col gap-0.5">
                {group !== null && (
                  <div className="flex items-center gap-2 pt-1.5">
                    <h3 className="eyebrow flex-1 text-gold">{group}</h3>
                    {!list.length && (
                      <button type="button" aria-label={`Remove the ${group} group`} onClick={() => setGroups(groups.filter((g) => g !== group))} className="p-1 text-muted">
                        <Icon name="x" size={12} />
                      </button>
                    )}
                  </div>
                )}
                <ul>
                  {list.map((i) => (
                    <li key={i.key}>
                      <button type="button" onClick={() => setOpen({ ingredient: i })} className="flex w-full items-center gap-2 py-1 text-left">
                        {i.swaps.length > 0 && (
                          <span className="text-gold">
                            <Icon name="swap" size={12} />
                          </span>
                        )}
                        <span className="text-[0.9375rem] font-medium">{i.name}</span>
                        <span className="font-wonk flex-1 text-xs italic">
                          {i.note && <span className="mr-2 text-soft">{i.note}</span>}
                          {i.swaps.length > 0 && <span className="mr-2 text-gold">swap: {i.swaps.join(", or ")}</span>}
                          {i.optional ? <span className="text-muted">optional</span> : !atHome.has(keyOf(i.name)) && <span className="text-out">not in pantry</span>}
                        </span>
                        <span className="text-sm text-soft">{i.amount}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
          <AddLine label="Add ingredient" placeholder="300 g shrimp, peeled" onAdd={addIngredients} />
          <AddLine label="Add a group" placeholder="Sauce" once onAdd={addGroup} />
        </div>
        {ingredients.length > 0 && <p className="font-wonk text-xs text-muted italic">Tap an ingredient to mark it optional, add a swap, or move it to another group.</p>}

        <SectionTitle title={steps.length ? `Steps · ${steps.length}` : "Steps"} />
        <div className="flex flex-col gap-2">
          {steps.length > 0 && (
            <ol className="flex flex-col gap-1">
              {steps.map((s, i) => (
                <li key={s.key}>
                  <button type="button" onClick={() => setOpen({ step: s })} className="flex w-full items-baseline gap-3 py-0.5 text-left">
                    <span className="font-wonk text-[0.8125rem] text-gold italic">{roman(i + 1)}</span>
                    <span className="text-sm text-soft">{s.text}</span>
                  </button>
                </li>
              ))}
            </ol>
          )}
          <AddLine label="Add step" placeholder="Simmer for 10 minutes" onAdd={(lines) => setDraft((d) => ({ ...d, steps: [...d.steps, ...lines.map((text) => ({ key: newKey(), text }))] }))} />
        </div>
        <datalist id="kitchen-items">
          {known.map((k) => (
            <option key={k.name} value={k.name} />
          ))}
        </datalist>
      </main>
      <BottomBar>
        <button type="button" disabled={!ready || saving} onClick={() => startSaving(() => save(draft, id))} className={primaryButton}>
          <Icon name="check" size={17} />
          {id === undefined ? "Save to menu" : "Save changes"}
        </button>
      </BottomBar>

      {open === "photo" && (
        <PhotoSheet
          dish={draft.name}
          hasPhoto={draft.photo !== null}
          onClose={close}
          onPick={(photo) => {
            change({ photo });
            close();
          }}
        />
      )}
      {open === "delete" && <ConfirmDialog icon="trash" title="Delete this recipe?" text="It comes off your menu for good. Your pantry stays as it is." keep="Keep it" confirm="Delete" busy={saving} onKeep={close} onConfirm={() => startSaving(() => deleteDish(id!))} />}
      {open === "leave" && <ConfirmDialog icon="pencil" title="Leave without saving?" text="What you changed here will be lost." keep="Keep editing" confirm="Leave" onKeep={close} onConfirm={leave} />}
      {typeof open === "object" && "ingredient" in open && (
        <IngredientSheet
          ingredient={open.ingredient}
          groups={groups}
          onClose={close}
          onSave={(next) => {
            change({ ingredients: ingredients.map((i) => (i.key === next.key ? next : i)) });
            close();
          }}
          onRemove={() => {
            change({ ingredients: ingredients.filter((i) => i.key !== open.ingredient.key) });
            close();
          }}
        />
      )}
      {typeof open === "object" && "step" in open && (
        <StepSheet
          key={open.step.key}
          number={steps.indexOf(open.step) + 1}
          count={steps.length}
          text={open.step.text}
          onClose={close}
          onMove={(by) => moveStep(open.step, by)}
          onSave={(text) => {
            replaceStep(open.step, text);
            close();
          }}
          onRemove={() => {
            change({ steps: steps.filter((s) => s.key !== open.step.key) });
            close();
          }}
        />
      )}
    </>
  );
}

function Measure({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span aria-hidden className="eyebrow text-gold">
        {title}
      </span>
      {children}
    </div>
  );
}
