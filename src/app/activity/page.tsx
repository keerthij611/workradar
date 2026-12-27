"use client";

import Link from "next/link";
import { describeAction } from "@/components/describe";
import { useStore } from "@/components/store";

export default function ActivityPage() {
  const { actions, undo, reset, savedIn } = useStore();
  return (
    <>
      <h1>What you decided</h1>
      <p className="muted">Saved in {savedIn}. Nothing is sent to Slack, Jira, GitHub or Email.</p>
      {actions.length ? (
        <>
          <ol className="list log">
            {[...actions].reverse().map((a) => (
              <li key={a.id} className="row">
                <Link href={`/item/${a.itemId}`} className="row-body">
                  {describeAction(a)}
                </Link>
                <button onClick={() => undo(a.id)}>Undo</button>
              </li>
            ))}
          </ol>
          <button onClick={reset}>Reset the demo</button>
        </>
      ) : (
        <div className="card empty">
          <h3>No decisions yet</h3>
          <p>When you assign, finish or snooze something, it appears here.</p>
          <Link href="/">Go to your queue</Link>
        </div>
      )}
    </>
  );
}
