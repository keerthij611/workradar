"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { RELEASE } from "@/lib/data";
import { describeAction } from "./describe";
import { useStore } from "./store";

const NAV = [
  ["/", "Dashboard"],
  ["/feed", "Priority feed"],
  ["/search", "Search"],
  ["/activity", "Activity"],
];

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { ready, actions, undo, error } = useStore();
  const last = actions.at(-1);

  return (
    <>
      <header className="top">
        <Link href="/" className="brand">
          <span className="logo" aria-hidden="true" />
          WorkRadar
        </Link>
        <nav aria-label="Main">
          {NAV.map(([href, label]) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>
              {label}
            </Link>
          ))}
        </nav>
        <span className="release">Release {RELEASE.label} · 2 days</span>
      </header>
      {error && <p className="banner" role="alert">{error}</p>}
      <main>{ready ? children : <p className="muted" role="status">Loading your team&apos;s day…</p>}</main>
      {last && (
        <div className="toast" role="status">
          <span>{describeAction(last)}</span>
          <button onClick={() => undo(last.id)}>Undo</button>
        </div>
      )}
    </>
  );
}
