"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Actions } from "@/components/Actions";
import { Row, Tags } from "@/components/bits";
import { useStore } from "@/components/store";
import { ownerName, shortDate } from "@/lib/engine";

export default function ItemPage() {
  const { id } = useParams<{ id: string }>();
  const { work } = useStore();
  const item = work.find((i) => i.id === id);

  if (!item)
    return (
      <div className="card empty">
        <h1>Item not found</h1>
        <p>There is no item called {id}. It may have been typed wrongly.</p>
        <Link href="/search">Search for it</Link>
      </div>
    );

  const related = work.filter((i) => i.id === item.openBlocker || i.openBlocker === item.id);
  const facts = [
    ["Owner", ownerName(item.owner)],
    ["Due", item.due ? shortDate(item.due) : "No date"],
    ["Open for", `${item.waitingDays} ${item.waitingDays === 1 ? "day" : "days"}`],
    ["Release", item.holdsRelease ? "Needed for it" : "Not needed"],
  ];

  return (
    <article>
      <p className="eyebrow">
        <Link href="/feed">← Priority feed</Link>
      </p>
      <Tags item={item} />
      <h1>{item.title}</h1>
      <p className="why">{item.reason}.</p>
      <div className="columns">
        <div className="card">
          <p>{item.detail}</p>
          {item.happened && (
            <p className="muted">
              Latest: {item.happened.at}. {item.happened.text}.
            </p>
          )}
          <dl>
            {facts.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <Actions key={item.id} item={item} />
        </div>
        <section className="card" aria-labelledby="related-title">
          <h2 id="related-title">Connected work</h2>
          {related.length ? (
            <ul className="list">
              {related.map((i) => (
                <Row key={i.id} item={i} />
              ))}
            </ul>
          ) : (
            <p className="muted">Nothing is waiting on this, and it waits for nothing.</p>
          )}
        </section>
      </div>
    </article>
  );
}
