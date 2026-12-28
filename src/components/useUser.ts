"use client";

import { useSyncExternalStore } from "react";
import { parseUser, readSession, subscribe } from "@/lib/session";

/** undefined while the browser has not been read yet, null when signed out. */
export function useUser() {
  const raw = useSyncExternalStore(subscribe, readSession, () => undefined);
  return raw === undefined ? undefined : parseUser(raw);
}
