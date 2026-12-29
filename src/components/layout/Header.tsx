"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, User, X } from "lucide-react";
import { CityPicker } from "@/components/city/CityPicker";
import { PRIMARY_NAV_ITEMS } from "@/lib/navigation";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

/**
 * Sticky top Header component (Next.js Client Component for active route state,
 * mobile menu toggle, and live auth indicator).
 */
function userLabel(user: { email?: string | null; phone?: string | null } | null | undefined): string | null {
  if (!user) return null;
  if (user.email) return user.email;
  if (user.phone) {
    const digits = user.phone.replace(/\D/g, "");
    return `+91 ••••• ${digits.slice(-4)}`;
  }
  return "Account";
}

export function Header() {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;

    const supabase = createClient();
    let active = true;

    void supabase.auth.getUser().then(({ data }) => {
      if (active) {
        setUserEmail(userLabel(data.user));
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) {
        setUserEmail(userLabel(session?.user));
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200 bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-baseline gap-2">
          <Link href="/" className="text-base font-semibold tracking-tight text-neutral-900">
            Rental Hatke
          </Link>
          <CityPicker />
        </div>

        {/* Desktop Navigation */}
        <nav aria-label="Primary" className="hidden items-center gap-6 md:flex">
          {PRIMARY_NAV_ITEMS.map((item) => {
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`text-sm transition-colors ${
                  isActive
                    ? "font-medium text-neutral-900 underline decoration-1 underline-offset-8"
                    : "text-neutral-500 hover:text-neutral-900"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          {userEmail ? (
            <Link
              href="/account"
              className="inline-flex max-w-[160px] items-center gap-1.5 rounded-md border border-neutral-900 px-3.5 py-1.5 text-xs font-medium text-neutral-900 transition hover:bg-neutral-900 hover:text-white sm:text-sm"
              title={userEmail}
            >
              <User className="h-4 w-4 shrink-0" />
              <span className="truncate">{userEmail.includes("@") ? userEmail.split("@")[0] : userEmail}</span>
            </Link>
          ) : (
            <Link
              href="/auth/login"
              className="inline-flex items-center gap-1.5 rounded-md border border-neutral-900 px-3.5 py-1.5 text-xs font-medium text-neutral-900 transition hover:bg-neutral-900 hover:text-white sm:text-sm"
            >
              <User className="h-4 w-4" />
              <span>Sign in</span>
            </Link>
          )}

          {/* Mobile Drawer Toggle */}
          <button
            type="button"
            onClick={() => setDrawerOpen((prev) => !prev)}
            aria-label={
              drawerOpen ? "Close navigation menu" : "Open navigation menu"
            }
            aria-expanded={drawerOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 text-neutral-700 hover:bg-neutral-100 md:hidden"
          >
            {drawerOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Slide-down Drawer (secondary quick links on small screens) */}
      {drawerOpen && (
        <div className="border-t border-neutral-200 bg-white px-4 py-3 md:hidden">
          <nav aria-label="Mobile drawer" className="flex flex-col gap-1">
            {PRIMARY_NAV_ITEMS.map((item) => {
              const isActive =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setDrawerOpen(false)}
                  className={`px-1 py-2.5 text-sm ${
                    isActive
                      ? "font-medium text-neutral-900"
                      : "text-neutral-500 hover:text-neutral-900"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      )}
    </header>
  );
}
