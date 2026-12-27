"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Summary } from "@/lib/summary";
import { useStore } from "./store";

export function SummaryCard() {
  const { actions } = useStore();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(true);
  const latest = useRef(actions);
  const [seen, setSeen] = useState(actions.length);

  useEffect(() => {
    latest.current = actions;
  }, [actions]);

  const request = useCallback(
    () =>
      fetch("/api/summary", { method: "POST", body: JSON.stringify({ actions: latest.current }) })
        .then((r) => (r.ok ? (r.json() as Promise<Summary>) : Promise.reject()))
        .then((s) => {
          setSummary(s);
          setSeen(latest.current.length);
          setFailed(false);
        })
        .catch(() => setFailed(true))
        .finally(() => setBusy(false)),
    [],
  );

  // Written once when the page opens; after that only on request, to limit AI cost.
  useEffect(() => {
    request();
  }, [request]);

  return (
    <section className="card summary" aria-labelledby="summary-title" aria-busy={busy}>
      <div className="card-head">
        <h2 id="summary-title">Today in brief</h2>
        {summary && <span className={`tag ${summary.source === "backup" ? "" : "good"}`}>{{ ai: "Written by AI, fact-checked", prepared: "Written by AI (prepared in advance)", backup: "Written by rules" }[summary.source]}</span>}
        <button onClick={() => { setBusy(true); request(); }} disabled={busy}>
          {busy ? "Writing…" : "Rewrite"}
        </button>
      </div>
      {failed && <p className="banner" role="alert">The summary could not be loaded. Everything else still works.</p>}
      {summary && (
        <ul>
          {summary.lines.map((line) => (
            <li key={line.text}>
              {line.text}{" "}
              {line.ids.map((id) => (
                <Link key={id} href={`/item/${id}`} className="chip">
                  {id}
                </Link>
              ))}
            </li>
          ))}
        </ul>
      )}
      {summary?.note && <p className="muted">{summary.note}</p>}
      {summary && seen !== actions.length && <p className="muted">You have made changes since this was written.</p>}
    </section>
  );
}
