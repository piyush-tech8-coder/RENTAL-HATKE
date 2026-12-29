import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getAdminSession } from "@/lib/auth/admin";

/**
 * For admin pages: sends non-admins to the login page or the /admin notice page.
 * Returns the admin's email when access is allowed.
 */
export async function requireAdminPage(next: string): Promise<{ email: string | null }> {
  await connection();
  const session = await getAdminSession();
  if (session.status === "unauthenticated") {
    redirect(`/auth/login?next=${encodeURIComponent(next)}`);
  }
  if (session.status !== "authorized") {
    redirect("/admin");
  }
  return { email: session.user.email };
}
