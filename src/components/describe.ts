import { ITEMS } from "@/lib/data";
import { person, type Action } from "@/lib/engine";

export function describeAction(a: Action): string {
  const title = ITEMS.find((i) => i.id === a.itemId)?.title ?? a.itemId;
  if (a.type === "assign") return `Gave “${title}” to ${person(a.value)?.name}.`;
  if (a.type === "done") return `Marked “${title}” done.`;
  return `Snoozed “${title}” (${a.value?.toLowerCase()}).`;
}
