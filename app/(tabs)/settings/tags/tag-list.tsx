"use client";

import { useState, useTransition } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Icon } from "@/components/icon";
import { createTag, removeTag, saveTagName } from "../../../tag-actions";
import { NameForm } from "../name-form";

type Tag = { id: number; name: string; dishes: number };
const dishCount = (n: number) => (n === 1 ? "1 dish" : `${n} dishes`);

export function TagList({ tags }: { tags: Tag[] }) {
  /** The tag being renamed, or "new". */
  const [editing, setEditing] = useState<number | "new">();
  const [deleting, setDeleting] = useState<Tag>();
  const [problem, setProblem] = useState<string>();
  const [busy, start] = useTransition();
  const save = (work: () => Promise<string | void>) =>
    start(async () => {
      const wrong = (await work()) || undefined;
      setProblem(wrong);
      if (!wrong) setEditing(undefined);
    });
  const stop = () => {
    setProblem(undefined);
    setEditing(undefined);
  };

  return (
    <>
      <ul className="flex flex-col">
        {tags.map((tag) => (
          <li key={tag.id} className="border-b border-line last:border-0">
            {editing === tag.id ? (
              <NameForm label="Tag name" name={tag.name} busy={busy} onSave={(name) => save(() => saveTagName(tag.id, name))} onCancel={stop} />
            ) : (
              <div className="flex items-center gap-3.5 py-2.5">
                <span className="text-gold">
                  <Icon name="tag" size={15} />
                </span>
                <span className="flex flex-1 flex-col">
                  <span className="font-wonk leading-tight font-semibold">{tag.name}</span>
                  <span className="font-wonk text-xs text-muted italic">{dishCount(tag.dishes)}</span>
                </span>
                <button type="button" aria-label={`Rename ${tag.name}`} onClick={() => setEditing(tag.id)} className="-my-2 p-2 text-soft">
                  <Icon name="pencil" size={15} />
                </button>
                <button type="button" aria-label={`Delete ${tag.name}`} onClick={() => (tag.dishes ? setDeleting(tag) : save(() => removeTag(tag.id)))} className="-my-2 -mr-2 p-2 text-out">
                  <Icon name="trash" size={15} />
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {problem && (
        <p role="alert" className="font-wonk text-sm text-out italic">
          {problem}
        </p>
      )}
      {editing === "new" ? (
        <NameForm label="New tag" busy={busy} onSave={(name) => save(() => createTag(name))} onCancel={stop} />
      ) : (
        <button type="button" onClick={() => setEditing("new")} className="flex items-center gap-2.5 rounded-[14px] border border-dashed border-line px-4 py-3 text-sm font-semibold text-gold">
          <Icon name="plus" size={14} />
          New tag
        </button>
      )}
      {deleting && (
        <ConfirmDialog
          icon="trash"
          title={`Delete ${deleting.name}?`}
          text={`It’ll come off ${dishCount(deleting.dishes)}. The dishes stay on the menu.`}
          keep="Keep it"
          confirm="Delete"
          busy={busy}
          onKeep={() => setDeleting(undefined)}
          onConfirm={() => save(() => removeTag(deleting.id).then(() => setDeleting(undefined)))}
        />
      )}
    </>
  );
}
