"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { primaryButton, roundButton } from "@/components/bottom-bar";
import { Icon } from "@/components/icon";
import { RecipeEditor } from "@/components/recipe-editor/recipe-editor";
import { SectionTitle } from "@/components/section-title";
import type { Draft } from "@/lib/draft";
import { getRecipe } from "./actions";

/** Start a new dish from a link, then check what was found. Or type it. */
export function AddRecipe({ known }: { known: { name: string; atHome: boolean }[] }) {
  const [link, setLink] = useState("");
  const [found, setFound] = useState<{ draft: Draft; from: string }>();
  const [problem, setProblem] = useState<string>();
  const [looking, startLooking] = useTransition();

  if (found) return <RecipeEditor title={`Check the recipe · from ${found.from}`} draft={found.draft} back={() => setFound(undefined)} known={known} />;

  return (
    <main className="flex flex-1 flex-col gap-4.5 px-6 pt-1.5 pb-5">
      <Link href="/menu" aria-label="Close" className={roundButton}>
        <Icon name="x" size={16} />
      </Link>
      <header className="flex flex-col gap-1">
        <p className="eyebrow text-gold">New dish</p>
        <h1 className="font-wonk text-[2rem] leading-tight font-semibold">Add a recipe</h1>
        <p className="font-wonk text-sm leading-[1.36] text-soft italic">I’ll pull out the ingredients and steps, then you check them.</p>
      </header>
      <SectionTitle title="From a link" />
      <form
        className="flex flex-col gap-4.5"
        onSubmit={(e) => {
          e.preventDefault();
          setProblem(undefined);
          startLooking(async () => {
            const answer = await getRecipe(link);
            if ("problem" in answer) setProblem(answer.problem);
            else setFound(answer);
          });
        }}
      >
        <label className="flex items-center gap-2.5 border-b border-line pb-2.5 focus-within:border-gold">
          <span className="text-muted">
            <Icon name="link" size={15} />
          </span>
          <input aria-label="Link" inputMode="url" autoCapitalize="none" autoComplete="off" placeholder="example.com/garlic-butter-shrimp-pasta" value={link} onChange={(e) => setLink(e.target.value)} className="min-w-0 flex-1 bg-transparent text-[0.9375rem] outline-none placeholder:text-muted" />
        </label>
        {problem && (
          <p role="alert" className="font-wonk text-sm text-out italic">
            {problem}
          </p>
        )}
        <button type="submit" disabled={looking || !link.trim()} className={primaryButton}>
          {looking ? "Reading the page…" : "Get recipe"}
        </button>
      </form>
      <div className="flex items-center justify-center gap-3 text-muted">
        <span className="h-px w-15 bg-line" />
        <span className="font-wonk text-sm italic">or</span>
        <span className="h-px w-15 bg-line" />
      </div>
      <Link href="/add/type" className="flex items-center gap-3 border-t border-line pt-3.5">
        <span className="text-soft">
          <Icon name="type" size={16} />
        </span>
        <span className="font-wonk flex-1 leading-tight font-semibold">Type it yourself</span>
        <span className="text-muted">
          <Icon name="chevron-right" size={16} />
        </span>
      </Link>
    </main>
  );
}
