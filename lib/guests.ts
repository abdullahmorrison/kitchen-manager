import type { Tx } from "./db";
import { door } from "./doors";
import { getSetting } from "./settings";

/** Whether whoever is at this door may come in now. Guests only may while Guest mode is on. */
export const isOpen = (db: Tx) => door() !== "guests" || getSetting(db, "guestMode") === "on";
