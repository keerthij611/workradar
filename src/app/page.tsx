"use client";

import Link from "next/link";
import { Actions } from "@/components/Actions";
import { Row, Tags } from "@/components/bits";
import { useStore } from "@/components/store";
import { useUser } from "@/components/useUser";
import { SummaryCard } from "@/components/SummaryCard";
import { PEOPLE } from "@/lib/data";
import { blocked, compare, decisions, headline, openItems, ownerName, topWork, urgent, type WorkItem } from "@/lib/engine";

function Chain({ root, work }: { root: WorkItem; work: WorkItem[] }) {
  const next = work.filter((i) => i.openBlocker === root.id).sort(compare);
  const away = PEOPLE.find((p) => p.id === root.owner)?.awayUntil;
  return (
    <li>
      <Link href={`/item/${root.id}`} className="node">
        <strong>{ownerName(root.owner)}</strong>
        <span>{root.title}</span>
        {away && <span className="tag bad">Away until {away}</span>}
      </Link>
      {next.length > 0 && (
        <ul>
          {next.map((i) => (
            <Chain key={i.id} root={i} work={work} />
          ))}
        </ul>
      )}
    </li>
  );
}

export default function Dashboard() {
  const { work } = useStore();
  const user = useUser();
  const queue = decisions(work);
  const [current, ...rest] = queue;
  const stuck = blocked(work);
  const roots = openItems(work).filter((i) => !i.openBlocker && i.waiters.length);
  const happened = work.filter((i) => i.happened);
  const glance = [
    ["Top work", topWork(work).length, "/feed?view=top"],
    ["Needs attention now", urgent(work).length, "/feed?view=urgent"],
    ["Blocked tasks", stuck.length, "/feed?view=blocked"],
    ["Updates since Friday", happened.length, "#happened"],
  ] as const;

  return (
    <>
      <p className="eyebrow">Monday 28 December · Good morning, {user?.name}</p>
      <h1>{headline(work)}</h1>

      <ul className="glance">
        {glance.map(([label, count, href]) => (
          <li key={label}>
            <Link href={href}>
              <strong>{count}</strong>
              <span>{label}</span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="columns">
        <section aria-labelledby="queue-title">
          <h2 id="queue-title">Your decision queue</h2>
          {current ? (
            <>
              <article className="card decision">
                <p className="eyebrow">Decide first of {queue.length}</p>
                <h3>{current.ask}</h3>
                <p>
                  <Link href={`/item/${current.id}`}>{current.title}</Link>
                </p>
                <p>{current.detail}</p>
                <p className="why">Why first: {current.reason.toLowerCase()}.</p>
                <Tags item={current} />
                <Actions key={current.id} item={current} />
              </article>
              {rest.length > 0 && (
                <>
                  <h3 className="next">Then</h3>
                  <ol className="list">
                    {rest.map((i, n) => (
                      <Row key={i.id} item={i} position={n + 2} />
                    ))}
                  </ol>
                </>
              )}
            </>
          ) : (
            <div className="card empty">
              <h3>All clear</h3>
              <p>You have taken every decision. Your choices are listed under Activity.</p>
              <Link href="/activity">See what you decided</Link>
            </div>
          )}
        </section>

        <div>
          <SummaryCard />

          <section className="card" aria-labelledby="chain-title">
            <h2 id="chain-title">Who is waiting on whom</h2>
            {roots.length ? (
              <ul className="chain">
                {roots.map((r) => (
                  <Chain key={r.id} root={r} work={work.filter((i) => i.status !== "done")} />
                ))}
              </ul>
            ) : (
              <p className="muted">Nobody is blocked.</p>
            )}
          </section>

          <section className="card" id="happened" aria-labelledby="happened-title">
            <h2 id="happened-title">Since Friday</h2>
            <ul className="happened">
              {["Today", "Sun", "Sat", "Fri"].flatMap((day) =>
                happened
                  .filter((i) => i.happened!.at.startsWith(day))
                  .map((i) => (
                    <li key={i.id}>
                      <span className="muted">{i.happened!.at}</span>
                      <Link href={`/item/${i.id}`}>{i.happened!.text}</Link>
                    </li>
                  )),
              )}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}
