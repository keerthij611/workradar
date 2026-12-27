"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { buildWork, isValidAction, type Action, type ActionType, type WorkItem } from "@/lib/engine";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

type Store = {
  ready: boolean;
  savedIn: "Supabase" | "this browser";
  work: WorkItem[];
  actions: Action[];
  error: string | null;
  act: (itemId: string, type: ActionType, value?: string) => void;
  undo: (actionId: string) => void;
  reset: () => void;
};

const Context = createContext<Store | null>(null);
const KEY = "workradar-actions";

function readLocal(): Action[] {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(saved) ? saved.filter(isValidAction) : [];
  } catch {
    return [];
  }
}

/** Signs the visitor in anonymously and returns their saved actions, or null if Supabase can't be used. */
async function loadRemote(): Promise<Action[] | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const db = createClient();
    const { data: session } = await db.auth.getSession();
    if (!session.session) {
      const { error } = await db.auth.signInAnonymously();
      if (error) return null;
    }
    const { data, error } = await db.from("actions").select("*").order("created_at");
    if (error) return null;
    return data
      .map((r) => ({ id: r.id, itemId: r.item_id, type: r.type, value: r.value, createdAt: r.created_at }))
      .filter(isValidAction);
  } catch {
    return null;
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [actions, setActions] = useState<Action[]>([]);
  const [ready, setReady] = useState(false);
  const [remote, setRemote] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadRemote().then((saved) => {
      setRemote(saved !== null);
      setActions(saved ?? readLocal());
      setReady(true);
    });
  }, []);

  useEffect(() => {
    if (ready && !remote) localStorage.setItem(KEY, JSON.stringify(actions));
  }, [actions, ready, remote]);

  const failed = () => setError("Your last change could not be saved to Supabase. Reload to see what was saved.");

  const act = useCallback(
    (itemId: string, type: ActionType, value?: string) => {
      const action: Action = { id: crypto.randomUUID(), itemId, type, value: value ?? null, createdAt: new Date().toISOString() };
      setActions((list) => [...list, action]);
      if (remote)
        createClient()
          .from("actions")
          .insert({ id: action.id, item_id: itemId, type, value: action.value })
          .then(({ error }) => error && failed());
    },
    [remote],
  );

  const remove = useCallback(
    (ids: string[]) => {
      setActions((list) => list.filter((a) => !ids.includes(a.id)));
      if (remote && ids.length)
        createClient()
          .from("actions")
          .delete()
          .in("id", ids)
          .then(({ error }) => error && failed());
    },
    [remote],
  );

  const value = useMemo<Store>(
    () => ({
      ready,
      savedIn: remote ? "Supabase" : "this browser",
      work: buildWork(actions),
      actions,
      error,
      act,
      undo: (id) => remove([id]),
      reset: () => remove(actions.map((a) => a.id)),
    }),
    [ready, remote, actions, error, act, remove],
  );

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useStore() {
  const store = useContext(Context);
  if (!store) throw new Error("StoreProvider is missing");
  return store;
}
