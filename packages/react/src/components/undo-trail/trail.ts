/** What goes with what. Plain data and no React, so a server can use the same rules. */

export interface UndoEntry {
  /** Tells the entries apart. */
  id: string;
  /** What was done, in the past tense: “Published the page”. */
  title: string;
  /** One line more, such as what it was done to. */
  detail?: string;
  /** When it happened, as an ISO date and time. */
  time?: string;
  /** Ids of the entries this one was built on. When one of them goes, this goes too. */
  needs?: readonly string[];
  /** Until when it can be taken back, as an ISO date and time. `false` for never. */
  until?: string | false;
  /** Why it cannot be taken back, or no longer. */
  reason?: string;
}

/** The entry and everything built on it that still stands, newest first. */
export function undoSet(entries: readonly UndoEntry[], id: string, undone: readonly string[]): string[] {
  const going = new Set([id]);
  // Going round until nothing is added, so the order of the entries does not matter.
  for (let size = 0; size !== going.size; ) {
    size = going.size;
    for (const entry of entries) if (entry.needs?.some((need) => going.has(need))) going.add(entry.id);
  }
  return entries.filter((entry) => going.has(entry.id) && !undone.includes(entry.id)).map((entry) => entry.id);
}

/** The entry and everything it was built on that was taken back, oldest first. */
export function redoSet(entries: readonly UndoEntry[], id: string, undone: readonly string[]): string[] {
  const back = new Set([id]);
  for (const need of back) for (const next of entries.find((entry) => entry.id === need)?.needs ?? []) back.add(next);
  return entries.filter((entry) => back.has(entry.id) && undone.includes(entry.id)).map((entry) => entry.id).reverse();
}

/** Whether an entry itself can still be taken back at this moment. */
export function isOpen(entry: UndoEntry, now: number): boolean {
  return entry.until === undefined || (entry.until !== false && Date.parse(entry.until) > now);
}
