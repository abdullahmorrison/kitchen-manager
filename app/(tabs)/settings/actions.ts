"use server";

import { revalidatePath } from "next/cache";
import { disconnect, newTypedCode, TYPED_MINUTES } from "@/lib/assistant/auth";
import { getDb, type Tx } from "@/lib/db";
import { KitchenError } from "@/lib/errors";
import { addSection, deleteSection, orderSections, renameSection } from "@/lib/sections";
import { setSetting } from "@/lib/settings";
import { syncShopping } from "@/lib/shopping";

/** Do some work in one go. Answers with what went wrong, if it's something to tell. */
async function attempt(work: (tx: Tx) => void): Promise<string | undefined> {
  try {
    getDb().transaction((tx) => work(tx));
  } catch (e) {
    if (e instanceof KitchenError) return e.message;
    throw e;
  }
  revalidatePath("/", "layout");
}

/** Actions can be called with anything, so check it. */
function checkName(name: string) {
  if (typeof name !== "string" || !name.trim() || name.length > 40) throw new Error("That isn’t a name for a section");
  return name;
}

export async function setAddWhen(value: "low" | "out") {
  await attempt((tx) => {
    setSetting(tx, "addWhen", value);
    syncShopping(tx);
  });
}

export async function setGuestMode(on: boolean) {
  await attempt((tx) => setSetting(tx, "guestMode", on ? "on" : "off"));
}

export const createSection = async (name: string) => attempt((tx) => addSection(tx, checkName(name)));
export const saveSectionName = async (id: number, name: string) => attempt((tx) => renameSection(tx, id, checkName(name)));
export const removeSection = async (id: number) => attempt((tx) => deleteSection(tx, id));
export const saveSectionOrder = async (ids: number[]) => attempt((tx) => orderSections(tx, ids));

/** A code to type while connecting an assistant. */
export const getCode = async () => ({ code: newTypedCode(getDb()), minutes: TYPED_MINUTES });
export const disconnectAssistant = async (id: number) => attempt((tx) => disconnect(tx, id));
