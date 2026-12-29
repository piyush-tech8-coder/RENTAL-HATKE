import type { Metadata } from "next";
import { Suspense } from "react";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { MobileNav } from "@/components/layout/MobileNav";
import { getSiteUrl } from "@/lib/supabase/config";
import "@fontsource-variable/hanken-grotesk";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: "Rental Hatke — Compare Bike & Rental Prices in India",
    template: "%s | Rental Hatke",
  },
  description:
    "Compare total prices for bike and scooter rentals, plus homestays and camping gear, across India, starting with Kolhapur and Pune. Local guides and student discounts too.",
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "Rental Hatke",
    title: "Rental Hatke — Compare Bike & Rental Prices in India",
    description:
      "Compare total prices for bike and scooter rentals, plus homestays and camping gear, across India, starting with Kolhapur and Pune. Local guides and student discounts too.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-white text-neutral-900">
        <Suspense
          fallback={
            <header className="sticky top-0 z-40 h-16 border-b border-neutral-200 bg-white" />
          }
        >
          <Header />
        </Suspense>
        <main className="flex-1">{children}</main>
        <Footer />
        <Suspense fallback={null}>
          <MobileNav />
        </Suspense>
      </body>
    </html>
  );
}
