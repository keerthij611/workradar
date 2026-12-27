"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Row } from "@/components/bits";
import { useStore } from "@/components/store";
import { blocked, decisions, openItems, topWork, urgent } from "@/lib/engine";

const VIEWS = { all: ["All open", openItems], top: ["Top work", topWork], urgent: ["Needs attention now", urgent], blocked: ["Blocked", blocked], mine: ["Needs my decision", decisions] } as const;

function Feed() {
  const { work } = useStore();
  const requested = useSearchParams().get("view") ?? "all";
  const view = requested in VIEWS ? (requested as keyof typeof VIEWS) : "all";
  const [source, setSource] = useState("All");
  const items = VIEWS[view][1](work).filter((i) => source === "All" || i.source === source);

  return (
    <>
      <h1>Priority feed</h1>
      <p className="muted">
        Ordered by plain rules: customers affected, then release work, then how many tasks are waiting, then due date, then age.
      </p>
      <div className="filters">
        {Object.entries(VIEWS).map(([key, [label, select]]) => (
          <Link key={key} href={`/feed?view=${key}`} aria-current={view === key ? "page" : undefined}>
            {label} <span>{select(work).length}</span>
          </Link>
        ))}
        <label>
          Source{" "}
          <select value={source} onChange={(e) => setSource(e.target.value)}>
            {["All", "Slack", "Jira", "GitHub", "Email"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      </div>
      {items.length ? (
        <ol className="list">
          {items.map((i, n) => (
            <Row key={i.id} item={i} position={n + 1} />
          ))}
        </ol>
      ) : (
        <div className="card empty">
          <h3>Nothing here</h3>
          <p>No open item matches this view.</p>
          <Link href="/feed" onClick={() => setSource("All")}>Show all open items</Link>
        </div>
      )}
    </>
  );
}

export default function FeedPage() {
  return (
    <Suspense>
      <Feed />
    </Suspense>
  );
}
