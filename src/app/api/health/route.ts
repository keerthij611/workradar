import { connection } from "next/server";
import { isSupabaseConfigured, supabaseEnv } from "@/lib/supabase/env";

// Visit /api/health to check that the app can reach Supabase.
export async function GET() {
  await connection(); // run on every request, not at build time
  if (!isSupabaseConfigured) {
    return Response.json({ connected: false, reason: "Fill in .env.local" }, { status: 503 });
  }
  const { url, key } = supabaseEnv();
  try {
    const res = await fetch(new URL("/auth/v1/health", url), {
      headers: { apikey: key },
      cache: "no-store",
    });
    return Response.json({ connected: res.ok, status: res.status }, { status: res.ok ? 200 : 502 });
  } catch {
    return Response.json({ connected: false, reason: "Could not reach Supabase" }, { status: 502 });
  }
}
