"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bookmark, Compass, Home, Search, TicketPercent } from "lucide-react";

const MOBILE_TABS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/search", label: "Compare", icon: Search },
  { href: "/guide", label: "Guide", icon: Compass },
  { href: "/discounts", label: "Discounts", icon: TicketPercent },
  { href: "/account", label: "Saved", icon: Bookmark },
];

/**
 * Sticky bottom navigation bar shown on mobile viewports (`md:hidden`) for thumb-friendly navigation.
 */
export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 shadow-[0_-8px_24px_-12px_rgba(36,27,75,0.25)] backdrop-blur md:hidden"
    >
      <ul className="grid grid-cols-5">
        {MOBILE_TABS.map(({ href, label, icon: Icon }) => {
          const isActive =
            href === "/"
              ? pathname === "/"
              : pathname === href || pathname.startsWith(`${href}/`);

          return (
            <li key={href}>
              <Link
                href={href}
                className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium transition-colors ${
                  isActive ? "text-grape" : "text-ink-soft hover:text-brand"
                }`}
              >
                <span className={`flex h-8 w-12 items-center justify-center rounded-full transition ${isActive ? "bg-grape/15" : ""}`}>
                  <Icon className={`h-5 w-5 ${isActive ? "stroke-[2.25]" : ""}`} />
                </span>
                <span>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
