"use client";

import { useState } from "react";
import { candidates, SNOOZE_OPTIONS, type WorkItem } from "@/lib/engine";
import { useStore } from "./store";

export function Actions({ item }: { item: WorkItem }) {
  const { work, act } = useStore();
  const [panel, setPanel] = useState<"assign" | "snooze" | null>(null);
  if (item.status !== "open") return <p className="muted">This item is {item.status}. Use Activity to undo it.</p>;

  const doneLabel = item.decision === "approve" ? "Approve" : item.decision === "answer" ? "Mark answered" : "Mark done";

  return (
    <div>
      <div className="buttons">
        <button className="primary" aria-expanded={panel === "assign"} onClick={() => setPanel(panel === "assign" ? null : "assign")}>
          Assign
        </button>
        <button onClick={() => act(item.id, "done")}>{doneLabel}</button>
        <button aria-expanded={panel === "snooze"} onClick={() => setPanel(panel === "snooze" ? null : "snooze")}>
          Snooze
        </button>
      </div>
      {panel === "assign" && (
        <div className="panel">
          {item.openBlocker && (
            <p className="hint">
              A new owner will not unblock this. It waits for <a href={`/item/${item.openBlocker}`}>{item.openBlocker}</a>.
            </p>
          )}
          <ul>
            {candidates(work, item).map((p) => (
              <li key={p.id}>
                <button onClick={() => { act(item.id, "assign", p.id); setPanel(null); }}>
                  <strong>{p.name}</strong>
                  <span className="muted">
                    {p.role} · {p.load} open{p.sameSkill ? " · same skill" : ""}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {panel === "snooze" && (
        <div className="panel buttons">
          {SNOOZE_OPTIONS.map((o) => (
            <button key={o} onClick={() => { act(item.id, "snooze", o); setPanel(null); }}>
              {o}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
