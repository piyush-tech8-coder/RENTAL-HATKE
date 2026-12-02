import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabasePublicEnv } from "./config";

/**
 * Server-side Supabase client for Server Components, Server Actions, and Route Handlers.
 * Reads and updates HTTP cookies via Next.js `cookies()` so RLS queries respect the logged-in user.
 */
export async function createClient() {
  const { url, anonKey } = getSupabasePublicEnv();
  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // `setAll` can be called from a Server Component where setting cookies is a no-op.
          // Session refresh is handled in `src/proxy.ts`.
        }
      },
    },
  });
}
