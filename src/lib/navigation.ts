export interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
}

/**
 * Shared navigation links for Header and MobileNav so routes stay consistent.
 */
export const PRIMARY_NAV_ITEMS: NavItem[] = [
  { href: "/search", label: "Compare Rentals", shortLabel: "Compare" },
  { href: "/guide", label: "Pune Guide", shortLabel: "Guide" },
  { href: "/discounts", label: "Student Discounts", shortLabel: "Discounts" },
  { href: "/account", label: "Saved & Alerts", shortLabel: "Saved" },
];

export const FOOTER_TRUST_ITEMS = [
  { href: "/about", label: "About Rental Hatke" },
  { href: "/disclosure", label: "Affiliate Disclosure" },
  { href: "/contact", label: "Contact" },
  { href: "/discounts/verify", label: "Shop Partner Check" },
];
