import { ITEMS, PEOPLE, TODAY, type Item, type Person } from "./data";

export type ActionType = "assign" | "done" | "snooze";
export type Action = { id: string; itemId: string; type: ActionType; value: string | null; createdAt: string };

export type WorkItem = Item & {
  status: "open" | "done" | "snoozed";
  snoozedUntil?: string;
  openBlocker?: string; // id of the unfinished item this one waits for
  blockerState?: "stuck" | "waiting"; // stuck: nobody available is working on the blocker
  waiters: string[]; // ids of open items that wait on this one, directly or through others
  reason: string;
};

export const SNOOZE_OPTIONS = ["In 2 hours", "Tomorrow 9 am", "After the release"];

export const person = (id: string | null | undefined): Person | undefined => PEOPLE.find((p) => p.id === id);
export const ownerName = (id: string | null) => (id === "ananya" ? "You" : (person(id)?.name ?? "No owner"));

/** Ignore anything that does not name a real item, person or option. */
export function isValidAction(a: unknown): a is Action {
  if (!a || typeof a !== "object") return false;
  const { itemId, type, value } = a as Action;
  if (!ITEMS.some((i) => i.id === itemId)) return false;
  if (type === "done") return true;
  if (type === "assign") return Boolean(person(value));
  return type === "snooze" && SNOOZE_OPTIONS.includes(value ?? "");
}

export function buildWork(actions: Action[] = []): WorkItem[] {
  const map = new Map<string, WorkItem>(
    ITEMS.map((i) => [i.id, { ...i, status: i.done ? "done" : "open", waiters: [], reason: "" }]),
  );

  for (const a of actions.filter(isValidAction)) {
    const item = map.get(a.itemId)!;
    if (a.type === "done") item.status = "done";
    if (a.type === "snooze") {
      item.status = "snoozed";
      item.snoozedUntil = a.value!;
    }
    if (a.type === "assign") {
      item.owner = a.value;
      item.decision = undefined; // the manager has decided
    }
  }

  const all = [...map.values()];
  for (const item of all) {
    if (item.status === "done" || !item.blockedBy) continue;
    const blocker = map.get(item.blockedBy)!;
    if (blocker.status === "done") continue;
    item.openBlocker = blocker.id;
  }
  for (const item of all) {
    let next = item.openBlocker;
    while (next) {
      const blocker = map.get(next)!;
      blocker.waiters.push(item.id);
      next = blocker.openBlocker;
    }
  }
  // A chain is stuck when the work at its root has no available owner.
  for (const item of all) {
    if (!item.openBlocker) continue;
    let root = map.get(item.openBlocker)!;
    while (root.openBlocker) root = map.get(root.openBlocker)!;
    const owner = person(root.owner);
    item.blockerState = !owner || owner.awayUntil ? "stuck" : "waiting";
  }
  for (const item of all) item.reason = explain(item);
  return all;
}

const dueRank = (i: Item) => i.due ?? "9999-99-99";

/** The ordering rules, compared one after another. There is no score. */
export function compare(a: WorkItem, b: WorkItem): number {
  return (
    Number(b.customerImpact ?? false) - Number(a.customerImpact ?? false) ||
    Number(b.holdsRelease ?? false) - Number(a.holdsRelease ?? false) ||
    b.waiters.length - a.waiters.length ||
    dueRank(a).localeCompare(dueRank(b)) ||
    b.waitingDays - a.waitingDays ||
    a.id.localeCompare(b.id)
  );
}

export function explain(i: WorkItem): string {
  const parts: string[] = [];
  if (i.customerImpact) parts.push("customers are affected now");
  if (i.holdsRelease) parts.push("needed for the release");
  if (i.waiters.length) parts.push(`${i.waiters.length} ${i.waiters.length === 1 ? "task is" : "tasks are"} waiting on it`);
  if (i.due) parts.push(i.due <= TODAY ? "due today" : `due ${shortDate(i.due)}`);
  if (!parts.length) parts.push(`open for ${i.waitingDays} ${i.waitingDays === 1 ? "day" : "days"}`);
  const text = parts.join(" · ");
  return text[0].toUpperCase() + text.slice(1);
}

export function shortDate(d: string) {
  return new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
}

export const openItems = (work: WorkItem[]) => work.filter((i) => i.status === "open").sort(compare);
export const decisions = (work: WorkItem[]) => openItems(work).filter((i) => i.decision);
export const blocked = (work: WorkItem[]) => openItems(work).filter((i) => i.openBlocker);
export const topWork = (work: WorkItem[]) => openItems(work).filter((i) => i.holdsRelease || i.customerImpact);
export const urgent = (work: WorkItem[]) => openItems(work).filter((i) => i.customerImpact || (i.due && i.due <= TODAY));

export function headline(work: WorkItem[]): string {
  const n = decisions(work).length;
  if (n === 0) return "All clear. No decision is waiting on you.";
  return `${n} ${n === 1 ? "decision is" : "decisions are"} waiting on you before the release.`;
}

/** Who could take an item: available people, same skill first, then fewest open items. */
export function candidates(work: WorkItem[], item: WorkItem) {
  return PEOPLE.filter((p) => !p.awayUntil && p.id !== item.owner)
    .map((p) => ({ ...p, load: openItems(work).filter((i) => i.owner === p.id).length, sameSkill: p.skill === item.skill }))
    .sort((a, b) => Number(b.sameSkill) - Number(a.sameSkill) || a.load - b.load);
}
