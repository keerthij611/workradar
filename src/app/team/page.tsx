"use client";

import Link from "next/link";
import { useStore } from "@/components/store";
import { PEOPLE } from "@/lib/data";
import { openItems, ownerName, type WorkItem } from "@/lib/engine";

// Grouped by what the manager should do about each person, not by task counts.
const GROUPS = [
  ["stuck", "Stuck: needs your help"],
  ["waiting", "Waiting for a teammate"],
  ["moving", "Moving"],
  ["away", "Away"],
] as const;

function Links({ items }: { items: WorkItem[] }) {
  return (
    <ul>
      {items.map((i) => (
        <li key={i.id}>
          <Link href={`/item/${i.id}`}>{i.title}</Link>
          {i.openBlocker && <span className="muted"> · needs {i.openBlocker}</span>}
        </li>
      ))}
    </ul>
  );
}

export default function TeamPage() {
  const { work } = useStore();
  const open = openItems(work);
  const people = PEOPLE.map((p) => {
    const mine = open.filter((i) => i.owner === p.id);
    const waiters = [...new Set(mine.flatMap((i) => i.waiters))]
      .map((id) => open.find((i) => i.id === id)?.owner)
      .filter((owner): owner is string => Boolean(owner) && owner !== p.id);
    const state = p.awayUntil ? "away" : mine.some((i) => i.blockerState === "stuck") ? "stuck" : mine.some((i) => i.openBlocker) ? "waiting" : "moving";
    return { ...p, mine, state, holding: [...new Set(waiters)].map(ownerName), finished: work.filter((i) => i.owner === p.id && i.status === "done").length };
  });

  return (
    <>
      <h1>Team</h1>
      <p className="muted">Who needs help first, and whose work other people are waiting for.</p>
      {GROUPS.map(([state, label]) => {
        const members = people.filter((p) => p.state === state);
        if (!members.length) return null;
        return (
          <section key={state} aria-label={label}>
            <h2 className={`group ${state}`}>{label}</h2>
            <ul className="people">
              {members.map((p) => (
                <li key={p.id} className={`card person ${state}`}>
                  <h3>{p.name}</h3>
                  <p className="muted">
                    {p.role}
                    {p.awayUntil ? ` · back ${p.awayUntil}` : ""} · {p.finished} finished
                  </p>
                  {p.holding.length > 0 && <p className="tag warn">{p.holding.join(" and ")} waiting on {p.name}</p>}
                  {p.mine.length ? <Links items={p.mine} /> : <p className="muted">Nothing open.</p>}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}
