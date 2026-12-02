import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArrowRight, ExternalLink, MapPin, TicketPercent } from "lucide-react";
import { GuideImage } from "@/components/guide/GuideImage";
import { ShopDiscountCard } from "@/components/guide/ShopDiscountCard";
import {
  getPlaces,
  getShopsWithOffers,
  type GuidePlace,
} from "@/lib/data/guide";
import {
  PLACE_TYPE_EMOJI,
  PLACE_TYPE_LABELS,
} from "@/lib/data/guide-fallback";
import type { PlaceType } from "@/types/database";

export const metadata: Metadata = {
  title: "Pune Local Guide — Food, Cafes & Student Discount Shops",
  description:
    "Explore Pune food spots, heritage cafes, viewpoints, and partner shops offering student discounts — with maps and photos.",
};

type GuidePageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const TYPE_ORDER: PlaceType[] = ["food", "cafe", "attraction", "viewpoint"];

function groupByType(places: GuidePlace[]): Record<string, GuidePlace[]> {
  return places.reduce<Record<string, GuidePlace[]>>((acc, p) => {
    (acc[p.place_type] ??= []).push(p);
    return acc;
  }, {});
}

function PlaceCard({ place }: { place: GuidePlace }) {
  const emoji = PLACE_TYPE_EMOJI[place.place_type] ?? "📍";
  const typeLabel = PLACE_TYPE_LABELS[place.place_type] ?? place.place_type;

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white transition hover:border-brand">
      <Link href={`/guide/${place.slug}`} className="block">
        <GuideImage
          src={place.image_url}
          alt={place.name}
          emoji={emoji}
          subtitle={`${place.area}, ${place.city_name}`}
          className="h-40 w-full"
        />
      </Link>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-xl bg-soft px-2 py-0.5 text-[11px] font-semibold text-ink">
              {emoji} {typeLabel}
            </span>
            {place.is_featured && (
              <span className="rounded-full bg-soft px-2 py-0.5 text-[10px] font-semibold text-ink">
                Featured
              </span>
            )}
          </div>

          <Link
            href={`/guide/${place.slug}`}
            className="block text-base font-semibold text-ink hover:text-ink"
          >
            {place.name}
          </Link>

          <div className="flex items-center justify-between gap-2 text-xs text-ink-soft">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3 w-3 shrink-0" />
              {place.area}, {place.city_name}
            </span>
            <span className="font-semibold text-ink">
              {place.price_range}
            </span>
          </div>

          <p className="line-clamp-3 text-sm leading-relaxed text-ink-soft">
            {place.description}
          </p>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3">
          <a
            href={place.map_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-2xl border border-line bg-soft px-3 py-1.5 text-xs font-semibold text-ink hover:bg-soft"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Open in Maps</span>
          </a>
          <Link
            href={`/guide/${place.slug}`}
            className="text-xs font-semibold text-ink-soft hover:text-brand"
          >
            Details →
          </Link>
        </div>
      </div>
    </article>
  );
}

async function GuideContent({ searchParams }: GuidePageProps) {
  await connection();
  const raw = await searchParams;
  const typeParam = Array.isArray(raw.type) ? raw.type[0] : raw.type;
  const activeType = TYPE_ORDER.includes(typeParam as PlaceType)
    ? (typeParam as PlaceType)
    : "all";

  const [{ places, dataSource }, { shops }] = await Promise.all([
    getPlaces("pune"),
    getShopsWithOffers("pune"),
  ]);

  const visiblePlaces =
    activeType === "all"
      ? places
      : places.filter((p) => p.place_type === activeType);
  const grouped = groupByType(visiblePlaces);

  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-8 sm:px-6 sm:py-10">
      {/* Header & Type Filters */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-line bg-soft px-3 py-1 text-xs font-semibold text-ink">
            <MapPin className="h-3.5 w-3.5" />
            Pune Local Guide
          </div>
          <span className="rounded-full bg-soft px-3 py-1 text-xs font-medium text-ink-soft">
            {dataSource === "supabase" ? "Live DB & Storage" : "Offline Preview"}
          </span>
        </div>

        <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Food, Cafes & Places Around Pune
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-ink-soft">
          Curated food joints, heritage cafes, forts, and weekend viewpoints around
          Pune — complete with Google Maps links and nearby shops offering student
          discounts.
        </p>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Link
            href="/guide"
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              activeType === "all"
                ? "bg-brand text-white"
                : "border border-line bg-white text-ink hover:bg-soft"
            }`}
          >
            All ({places.length})
          </Link>
          {TYPE_ORDER.map((type) => (
            <Link
              key={type}
              href={`/guide?type=${type}`}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                activeType === type
                  ? "bg-ink-soft text-white"
                  : "border border-line bg-white text-ink hover:bg-soft"
              }`}
            >
              {PLACE_TYPE_EMOJI[type]} {PLACE_TYPE_LABELS[type]}
            </Link>
          ))}
          <Link
            href="/guide/shops"
            className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-brand px-4 py-1.5 text-xs font-semibold text-white hover:bg-ink"
          >
            <TicketPercent className="h-3.5 w-3.5" />
            <span>Student Discount Shops ({shops.length})</span>
          </Link>
        </div>
      </section>

      {/* Places grouped by type */}
      <div className="space-y-10">
        {TYPE_ORDER.filter((t) => grouped[t]?.length).map((type) => (
          <section key={type} className="space-y-4">
            <h2 className="flex items-center gap-2 text-xl font-semibold text-ink">
              <span>{PLACE_TYPE_EMOJI[type]}</span>
              <span>{PLACE_TYPE_LABELS[type]}</span>
            </h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {grouped[type].map((place) => (
                <PlaceCard key={place.id} place={place} />
              ))}
            </div>
          </section>
        ))}
      </div>

      {/* Partner Shops Offering Student Discounts */}
      <section className="space-y-4 border-t border-line pt-10">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2 className="flex items-center gap-2 text-xl font-semibold text-ink sm:text-2xl">
              <TicketPercent className="h-5 w-5 text-emerald-700" />
              <span>Shops Offering Student Discounts</span>
            </h2>
            <p className="text-sm text-ink-soft">
              Partner Pune cafes, gear stores, and rental desks with student deals.
            </p>
          </div>
          <Link
            href="/guide/shops"
            className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:text-emerald-700"
          >
            <span>Open full shops directory</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          {shops.map((shop) => (
            <ShopDiscountCard key={shop.id} shop={shop} />
          ))}
        </div>
      </section>
    </div>
  );
}

export default function GuidePage({ searchParams }: GuidePageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
          <div className="h-10 w-64 animate-pulse rounded-2xl bg-line" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <div className="h-72 animate-pulse rounded-2xl bg-line" />
            <div className="h-72 animate-pulse rounded-2xl bg-line" />
            <div className="h-72 animate-pulse rounded-2xl bg-line" />
          </div>
        </div>
      }
    >
      <GuideContent searchParams={searchParams} />
    </Suspense>
  );
}
