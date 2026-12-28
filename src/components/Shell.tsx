"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { RELEASE } from "@/lib/data";
import { signOut } from "@/lib/session";
import { Backdrop } from "./Backdrop";
import { describeAction } from "./describe";
import { useStore } from "./store";
import { useUser } from "./useUser";

const NAV = [
  ["/", "Dashboard"],
  ["/feed", "Priority feed"],
  ["/team", "Team"],
  ["/search", "Search"],
  ["/activity", "Activity"],
];

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { ready, actions, undo, error } = useStore();
  const last = actions.at(-1);
  const user = useUser();
  const router = useRouter();
  const onSignIn = path === "/signin";

  // Every page except sign-in needs a signed-in person.
  useEffect(() => {
    if (user === null && !onSignIn) router.replace("/signin");
  }, [user, onSignIn, router]);

  return (
    <>
      <Backdrop />
      <header className="top">
        <Link href="/" className="brand">
          <span className="logo" aria-hidden="true" />
          WorkRadar
        </Link>
        {user && (
        <nav aria-label="Main">
          {NAV.map(([href, label]) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>
              {label}
            </Link>
          ))}
        </nav>
        )}
        <span className="release">Release {RELEASE.label} · 2 days</span>
        {user && (
          <span className="account">
            {user.name} <button onClick={signOut}>Sign out</button>
          </span>
        )}
      </header>
      {error && <p className="banner" role="alert">{error}</p>}
      <main>{onSignIn || (ready && user) ? children : <p className="muted" role="status">Loading your team&apos;s day…</p>}</main>
      {last && user && (
        <div className="toast" role="status">
          <span>{describeAction(last)}</span>
          <button onClick={() => undo(last.id)}>Undo</button>
        </div>
      )}
    </>
  );
}
