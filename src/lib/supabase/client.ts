import { createBrowserClient } from "@supabase/ssr";
import { getSupabasePublicEnv } from "./config";

/**
 * Browser-side Supabase client for Client Components (e.g. auth forms, saved toggles).
 * Uses `@supabase/ssr` so auth sessions stay synced with cookies automatically.
 */
export function createClient() {
  const { url, anonKey } = getSupabasePublicEnv();
  return createBrowserClient(url, anonKey);
}
