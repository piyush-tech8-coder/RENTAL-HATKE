import { isSupabaseAdminConfigured, isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export type AdminSessionResult =
  | {
      status: "unconfigured";
      user: null;
      adminConfigured: boolean;
    }
  | {
      status: "unauthenticated";
      user: null;
      adminConfigured: boolean;
    }
  | {
      status: "forbidden";
      user: { id: string; email: string | null };
      adminConfigured: boolean;
    }
  | {
      status: "authorized";
      user: { id: string; email: string | null };
      adminConfigured: boolean;
    };

function getConfiguredAdminEmails(): Set<string> {
  const raw = process.env.ADMIN_EMAILS ?? "";
  return new Set(
    raw
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean)
  );
}

/**
 * Verifies that the current request has an authenticated Supabase user who is
 * authorized as an admin via `user.app_metadata.role === "admin"` or `ADMIN_EMAILS`.
 */
export async function getAdminSession(): Promise<AdminSessionResult> {
  const adminConfigured = isSupabaseAdminConfigured();

  if (!isSupabaseConfigured()) {
    return { status: "unconfigured", user: null, adminConfigured };
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return { status: "unauthenticated", user: null, adminConfigured };
    }

    const appRole = user.app_metadata?.role;
    const email = user.email?.trim().toLowerCase() ?? "";
    const allowedEmails = getConfiguredAdminEmails();

    const isAdmin =
      appRole === "admin" || (Boolean(email) && allowedEmails.has(email));

    if (!isAdmin) {
      return {
        status: "forbidden",
        user: { id: user.id, email: user.email ?? null },
        adminConfigured,
      };
    }

    return {
      status: "authorized",
      user: { id: user.id, email: user.email ?? null },
      adminConfigured,
    };
  } catch {
    return { status: "unauthenticated", user: null, adminConfigured };
  }
}
