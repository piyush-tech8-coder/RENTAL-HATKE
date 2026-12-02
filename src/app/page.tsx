import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArrowRight, Bike, Building2, Compass, Search, Sparkles, Tent, TicketPercent, Wallet } from "lucide-react";
import { CountUp } from "@/components/home/CountUp";
import { HeroArt } from "@/components/home/HeroArt";
import { RotatingWord } from "@/components/home/RotatingWord";
import { Reveal } from "@/components/ui/Reveal";
import { ComparisonCard } from "@/components/search/ComparisonCard";
import { SearchBar } from "@/components/search/SearchBar";
import { getCatalogMeta, searchComparisons } from "@/lib/data/rentals";

const CATEGORY_CARDS = [
  {
    slug: "hotels-homestays",
    name: "Hotels & Homestays",
    description: "Compare total nightly rates with taxes & free cancellation.",
    icon: Building2,
    tone: "from-grape to-sky",
    glow: "hover:shadow-[0_18px_36px_-14px_rgba(109,74,255,0.45)]",
    badge: "Koregaon Park · Baner · Viman Nagar",
  },
  {
    slug: "bikes-scooters",
    name: "Bikes & Scooters",
    description: "Compare daily Activa, Himalayan & EV rentals with deposit info.",
    icon: Bike,
    tone: "from-brand to-sun",
    glow: "hover:shadow-[0_18px_36px_-14px_rgba(232,68,26,0.45)]",
    badge: "FC Road · Kothrud · Hinjewadi",
  },
  {
    slug: "camping-gear",
    name: "Camping Gear",
    description: "Tents, sleeping bags & trek kits for Sahyadri weekend trips.",
    icon: Tent,
    tone: "from-mint to-sky",
    glow: "hover:shadow-[0_18px_36px_-14px_rgba(25,195,160,0.5)]",
    badge: "Lonavala · Pawna · Sinhagad",
  },
];

async function HomeSearchSection() {
  await connection();
  const { cities, categories } = await getCatalogMeta();
  return <SearchBar cities={cities} categories={categories} />;
}

const VIBES = [
  { label: "🏍️ Weekend ride", href: "/search?city=all&category=bikes-scooters" },
  { label: "🏕️ Camp under stars", href: "/search?city=all&category=camping-gear" },
  { label: "🛏️ Cozy stay", href: "/search?city=all&category=hotels-homestays" },
  { label: "🎓 Student deals", href: "/discounts" },
];

const STEPS = [
  { icon: Search, title: "Search", text: "Pick what you need, where and when.", tone: "bg-grape" },
  { icon: Wallet, title: "Compare", text: "See the true total, taxes and deposits included.", tone: "bg-brand" },
  { icon: Sparkles, title: "Enjoy", text: "Book the best deal and go have fun.", tone: "bg-mint" },
];

async function StatsStrip() {
  await connection();
  const { items } = await searchComparisons({});
  const providers = new Set(items.flatMap((i) => i.quotes.map((q) => q.providerName))).size;
  const bestSaving = items.reduce((m, i) => Math.max(m, i.savingsAmount), 0);
  const stats = [
    { value: items.length, label: "rentals compared", tone: "bg-grape/10 text-grape" },
    { value: providers, label: "trusted providers", tone: "bg-mint/15 text-[#0b8f74]" },
    { value: bestSaving, prefix: "₹", label: "biggest saving today", tone: "bg-sun/30 text-[#8a5b00]" },
  ];
  return (
    <div className="grid grid-cols-3 gap-3 sm:gap-4">
      {stats.map((st) => (
        <div key={st.label} className={`rounded-3xl px-3 py-4 text-center sm:py-5 ${st.tone}`}>
          <p className="text-2xl font-extrabold sm:text-4xl">
            <CountUp value={st.value} prefix={st.prefix} />
          </p>
          <p className="mt-1 text-[11px] font-semibold sm:text-sm">{st.label}</p>
        </div>
      ))}
    </div>
  );
}

async function FeaturedDealsSection() {
  await connection();
  const { items, dataSource, generatedAtMs } = await searchComparisons({ sort: "savings" });
  const topDeals = items.slice(0, 3);
  const nowMs = generatedAtMs;

  return (
    <section className="space-y-4">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-extrabold text-ink sm:text-3xl">
              Today’s happiest deals 🎉
            </h2>
            <span className="rounded-full bg-sun/40 px-2.5 py-0.5 text-xs font-semibold text-ink">
              {dataSource === "supabase" ? "Live DB" : "Offline Preview"}
            </span>
          </div>
          <p className="text-sm text-ink-soft">
            Taxes and deposits shown upfront.
          </p>
        </div>
        <Link
          href="/search"
          className="inline-flex items-center gap-1 rounded-full bg-white px-4 py-2 text-sm font-bold text-grape ring-1 ring-grape/20 transition hover:bg-grape hover:text-white"
        >
          <span>View all {items.length} rentals</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="space-y-4">
        {topDeals.map((item) => (
          <ComparisonCard key={item.id} item={item} units={1} nowMs={nowMs} />
        ))}
      </div>
    </section>
  );
}

export default function HomePage() {
  return (
    <div className="mx-auto max-w-6xl space-y-16 px-4 py-8 sm:space-y-20 sm:px-6 sm:py-12">
      {/* Hero */}
      <section className="space-y-10">
        <div className="grid items-center gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-grape shadow-sm ring-1 ring-grape/20">
              <Sparkles className="h-3.5 w-3.5" /> India’s happiest way to rent
            </span>
            <h1 className="text-4xl font-extrabold leading-[1.05] text-ink sm:text-6xl">
              The best deal on India <RotatingWord />
              <span className="text-brand">.</span>
            </h1>
            <p className="max-w-lg text-base leading-relaxed text-ink-soft sm:text-lg">
              Compare real prices across providers, with taxes, deposits and cancellation
              rules included. No surprises, just good days.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {VIBES.map((v) => (
                <Link
                  key={v.label}
                  href={v.href}
                  className="press rounded-full bg-white px-4 py-2 text-sm font-semibold text-ink shadow-sm ring-1 ring-line transition hover:-translate-y-0.5 hover:bg-sun hover:ring-sun"
                >
                  {v.label}
                </Link>
              ))}
            </div>
          </div>
          <HeroArt />
        </div>

        <div className="rounded-[28px] bg-gradient-to-r from-brand via-blush to-grape p-[3px] shadow-[0_24px_48px_-24px_rgba(109,74,255,0.5)]">
          <Suspense
            fallback={<div className="h-32 animate-pulse rounded-[25px] bg-white" />}
          >
            <HomeSearchSection />
          </Suspense>
        </div>

        <Suspense fallback={<div className="h-24 animate-pulse rounded-3xl bg-soft" />}>
          <StatsStrip />
        </Suspense>
      </section>

      {/* Categories */}
      <Reveal>
        <section className="space-y-5">
          <h2 className="text-2xl font-extrabold text-ink sm:text-3xl">What are you in the mood for?</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {CATEGORY_CARDS.map(({ slug, name, description, icon: Icon, badge, tone, glow }) => (
              <Link
                key={slug}
                href={`/search?city=all&category=${slug}`}
                className={`card-pop group flex flex-col justify-between gap-6 rounded-3xl bg-white p-6 ring-1 ring-line ${glow}`}
              >
                <div className="space-y-4">
                  <span className={`wiggle-hover inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${tone} text-white shadow-md`}>
                    <Icon className="h-7 w-7" strokeWidth={1.8} />
                  </span>
                  <h3 className="flex items-center justify-between text-lg font-bold text-ink">
                    <span>{name}</span>
                    <ArrowRight className="h-5 w-5 text-ink-mute transition group-hover:translate-x-1 group-hover:text-brand" />
                  </h3>
                  <p className="text-sm leading-relaxed text-ink-soft">{description}</p>
                </div>
                <p className="rounded-full bg-soft px-3 py-1.5 text-xs font-semibold text-ink-soft">{badge}</p>
              </Link>
            ))}
          </div>
        </section>
      </Reveal>

      {/* Featured deals */}
      <Reveal>
        <Suspense
          fallback={
            <div className="space-y-4">
              <div className="h-48 animate-pulse rounded-3xl bg-soft" />
              <div className="h-48 animate-pulse rounded-3xl bg-soft" />
            </div>
          }
        >
          <FeaturedDealsSection />
        </Suspense>
      </Reveal>

      {/* How it works */}
      <Reveal>
        <section className="rounded-[32px] bg-white p-6 ring-1 ring-line sm:p-10">
          <h2 className="text-center text-2xl font-extrabold text-ink sm:text-3xl">Three easy steps to a happy trip</h2>
          <ol className="mt-8 grid gap-6 sm:grid-cols-3">
            {STEPS.map(({ icon: Icon, title, text, tone }, i) => (
              <li key={title} className="flex flex-col items-center gap-3 text-center">
                <span className={`relative inline-flex h-16 w-16 items-center justify-center rounded-full ${tone} text-white shadow-lg`}>
                  <Icon className="h-7 w-7" />
                  <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-sun text-xs font-extrabold text-ink">
                    {i + 1}
                  </span>
                </span>
                <h3 className="text-lg font-bold text-ink">{title}</h3>
                <p className="max-w-[16rem] text-sm text-ink-soft">{text}</p>
              </li>
            ))}
          </ol>
        </section>
      </Reveal>

      {/* Guide & student perks */}
      <Reveal>
        <section className="grid gap-4 md:grid-cols-2">
          <Link
            href="/guide"
            className="card-pop group relative overflow-hidden rounded-3xl bg-gradient-to-br from-sun to-brand p-7 text-ink"
          >
            <Compass className="float-slow absolute -right-4 -top-4 h-32 w-32 text-white/30" strokeWidth={1.2} />
            <h3 className="relative flex items-center gap-2 text-xl font-extrabold">
              Pune local guide <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1" />
            </h3>
            <p className="relative mt-2 max-w-sm text-sm font-medium leading-relaxed">
              Food spots, cafes and weekend viewpoints, with map links and partner shops nearby.
            </p>
          </Link>
          <Link
            href="/discounts"
            className="card-pop group relative overflow-hidden rounded-3xl bg-gradient-to-br from-grape to-blush p-7 text-white"
          >
            <TicketPercent className="float absolute -right-4 -top-4 h-32 w-32 text-white/25" strokeWidth={1.2} />
            <h3 className="relative flex items-center gap-2 text-xl font-extrabold">
              Student discounts <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1" />
            </h3>
            <p className="relative mt-2 max-w-sm text-sm font-medium leading-relaxed">
              Coupon codes and QR passes for college students at local cafes, gear shops and rental desks.
            </p>
          </Link>
        </section>
      </Reveal>
    </div>
  );
}
