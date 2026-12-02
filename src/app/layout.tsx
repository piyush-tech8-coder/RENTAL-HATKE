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
    default: "Rental Hatke — Compare Rental Prices in Pune",
    template: "%s | Rental Hatke",
  },
  description:
    "Compare total prices across hotels, homestays, bikes, scooters, and camping gear in Pune — plus local guides and student discounts.",
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "Rental Hatke",
    title: "Rental Hatke — Compare Rental Prices in Pune",
    description:
      "Compare total prices across hotels, homestays, bikes, scooters, and camping gear in Pune — plus local guides and student discounts.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-white text-ink">
        <Suspense
          fallback={
            <header className="sticky top-0 z-40 h-16 border-b border-line bg-white" />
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
