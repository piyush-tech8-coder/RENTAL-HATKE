import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArrowRight, BadgeCheck, Building2, Clock, Receipt, Tent } from "lucide-react";
import { BikeHero3D } from "@/components/home/BikeHero3D";
import { getSelectedCity } from "@/lib/city-server";
import { DESTINATIONS } from "@/lib/rides";
import { ComparisonCard } from "@/components/search/ComparisonCard";
import { SearchBar } from "@/components/search/SearchBar";
import { getCatalogMeta, searchComparisons } from "@/lib/data/rentals";

const POINTS = [
  { icon: Receipt, title: "All-in price", text: "Taxes, fees and deposit shown before you click." },
  { icon: Clock, title: "Fresh prices", text: "Refreshed every 6 hours. Each card shows its age." },
  { icon: BadgeCheck, title: "No scraping", text: "Official partner feeds and verified manual quotes only." },
];

async function HeroSearch() {
  await connection();
  const { cities, categories } = await getCatalogMeta();
  const city = await getSelectedCity();
  return (
    <SearchBar
      cities={cities}
      categories={categories}
      key={city.slug}
      initialValues={{ city: city.slug, category: "bikes-scooters" }}
    />
  );
}

async function BikeDeals() {
  await connection();
  const city = await getSelectedCity();
  const { items, generatedAtMs } = await searchComparisons({
    city: city.slug,
    category: "bikes-scooters",
    sort: "savings",
  });
  const deals = items.slice(0, 3);
  if (deals.length === 0) return null;

  return (
    <section className="space-y-5">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-neutral-900 sm:text-3xl">
            Bike deals in {city.name}
          </h2>
          <p className="mt-1 text-sm text-neutral-500">Biggest gaps between providers.</p>
        </div>
        <Link
          href={`/search?city=${city.slug}&category=bikes-scooters`}
          className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-neutral-900 hover:text-neutral-500"
        >
          All bikes <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
      <div className="space-y-4">
        {deals.map((item) => (
          <ComparisonCard key={item.id} item={item} units={1} nowMs={generatedAtMs} />
        ))}
      </div>
    </section>
  );
}

async function WhereTo() {
  const city = await getSelectedCity();
  const places = DESTINATIONS[city.slug] ?? [];
  if (places.length === 0) return null;
  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-neutral-900 sm:text-3xl">Where to this weekend?</h2>
        <p className="mt-1 text-sm text-neutral-500">Pick a spot, split the cost, send it to the group.</p>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {places.map((d) => (
          <Link key={d.slug} href={`/ride?city=${city.slug}&to=${d.slug}`} className="group rounded-xl border border-neutral-200 bg-white p-4 transition hover:border-neutral-900">
            <span className="block text-3xl font-semibold text-neutral-900">{d.km}<span className="text-sm font-medium text-neutral-500"> km</span></span>
            <span className="mt-3 flex items-center justify-between gap-2 text-sm font-semibold text-neutral-900">
              {d.name}
              <ArrowRight className="h-4 w-4 shrink-0 transition group-hover:translate-x-0.5" />
            </span>
            <span className="mt-1 block text-xs text-neutral-500">{d.note}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

export default function HomePage() {
  return (
    <div className="mx-auto max-w-6xl space-y-16 px-4 py-10 sm:space-y-20 sm:px-6 sm:py-16">
      {/* Hero */}
      <section className="grid items-center gap-10 lg:grid-cols-2">
        <div className="space-y-6">
          <p className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-3 py-1 text-xs font-semibold text-neutral-700">
            <span className="h-2 w-2 rounded-full bg-[#c8ff3d] ring-1 ring-neutral-900" />
            Bike &amp; scooter rentals · Starting in Kolhapur
          </p>
          <h1 className="text-4xl font-semibold leading-[1.05] tracking-tight text-neutral-900 sm:text-6xl">
            Rent the ride.
            <br />
            Skip the markup.
          </h1>
          <p className="max-w-md text-base leading-relaxed text-neutral-600 sm:text-lg">
            Compare real, all-in prices for bikes and scooters. Deposit, taxes and
            cancellation rules included, so there are no surprises at pickup.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/search?category=bikes-scooters"
              className="inline-flex items-center gap-2 rounded-full bg-neutral-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-neutral-700 active:scale-95"
            >
              Compare bikes <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/guide"
              className="inline-flex items-center gap-2 rounded-full border border-neutral-300 bg-white px-6 py-3 text-sm font-semibold text-neutral-900 transition hover:border-neutral-900 active:scale-95"
            >
              Explore your city
            </Link>
          </div>
        </div>

        <BikeHero3D />
      </section>

      {/* Search */}
      <section aria-label="Search rentals" className="-mt-6 sm:-mt-10">
        <Suspense fallback={<div className="h-36 animate-pulse rounded-lg bg-neutral-100" />}>
          <HeroSearch />
        </Suspense>
      </section>

      <Suspense fallback={<div className="h-40 animate-pulse rounded-lg bg-neutral-100" />}>
        <WhereTo />
      </Suspense>

      {/* Deals */}
      <Suspense fallback={<div className="h-48 animate-pulse rounded-lg bg-neutral-100" />}>
        <BikeDeals />
      </Suspense>

      {/* Why */}
      <section className="grid gap-8 sm:grid-cols-3">
        {POINTS.map(({ icon: Icon, title, text }) => (
          <div key={title} className="space-y-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#c8ff3d] text-neutral-900">
              <Icon className="h-5 w-5" strokeWidth={1.75} />
            </span>
            <h3 className="text-base font-semibold text-neutral-900">{title}</h3>
            <p className="text-sm leading-relaxed text-neutral-600">{text}</p>
          </div>
        ))}
      </section>

      {/* Other rentals */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold tracking-tight text-neutral-900">Also compare</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {[
            { slug: "hotels-homestays", name: "Stays & Homestays", text: "Nightly totals with taxes and free-cancel filters.", icon: Building2 },
            { slug: "camping-gear", name: "Camping Gear", text: "Tents and trek kits for weekend getaways.", icon: Tent },
          ].map(({ slug, name, text, icon: Icon }) => (
            <Link
              key={slug}
              href={`/search?category=${slug}`}
              className="group flex items-center justify-between gap-4 rounded-lg border border-neutral-200 bg-white p-5 transition hover:border-neutral-900"
            >
              <div className="flex items-center gap-4">
                <Icon className="h-6 w-6 text-neutral-900" strokeWidth={1.5} />
                <div>
                  <p className="font-semibold text-neutral-900">{name}</p>
                  <p className="text-sm text-neutral-500">{text}</p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-neutral-400 transition group-hover:translate-x-1 group-hover:text-neutral-900" />
            </Link>
          ))}
        </div>
      </section>

      {/* Guide + discounts */}
      <section className="grid gap-4 md:grid-cols-2">
        <Link href="/guide" className="group rounded-lg border border-neutral-200 bg-white p-6 transition hover:border-neutral-900">
          <h3 className="flex items-center justify-between text-lg font-semibold text-neutral-900">
            Local guide
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-neutral-600">
            Food spots, cafes and viewpoints, with map links and partner shops nearby.
          </p>
        </Link>
        <Link href="/discounts" className="group rounded-lg bg-[#c8ff3d] p-6 text-neutral-900 transition hover:brightness-95">
          <h3 className="flex items-center justify-between text-lg font-semibold">
            Student discounts
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
          </h3>
          <p className="mt-2 text-sm leading-relaxed">
            Coupon codes and QR passes for college students at local cafes, gear shops and rental desks.
          </p>
        </Link>
      </section>
    </div>
  );
}
