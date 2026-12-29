import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArrowLeft, ExternalLink, MapPin, TicketPercent } from "lucide-react";
import { GuideImage } from "@/components/guide/GuideImage";
import { ShopDiscountCard } from "@/components/guide/ShopDiscountCard";
import { getPlaceDetail } from "@/lib/data/guide";
import {
  PLACE_TYPE_EMOJI,
  PLACE_TYPE_LABELS,
} from "@/lib/data/guide-fallback";

type PlacePageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params,
}: PlacePageProps): Promise<Metadata> {
  const { slug } = await params;
  const detail = await getPlaceDetail(slug);
  if (!detail) {
    return { title: "Place Not Found" };
  }
  return {
    title: `${detail.place.name} (${detail.place.area}, ${detail.place.city_name})`,
    description: detail.place.description,
  };
}

async function PlaceDetailContent({ params }: PlacePageProps) {
  await connection();
  const { slug } = await params;
  const detail = await getPlaceDetail(slug);

  if (!detail) {
    notFound();
  }

  const { place, nearbyShops, dataSource } = detail;
  const emoji = PLACE_TYPE_EMOJI[place.place_type] ?? "📍";
  const typeLabel = PLACE_TYPE_LABELS[place.place_type] ?? place.place_type;

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/guide"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to City Guide
        </Link>
        <span className="rounded-full bg-soft px-3 py-1 text-xs font-medium text-ink-soft">
          {dataSource === "supabase" ? "Live DB & Storage" : "Offline Preview"}
        </span>
      </div>

      {/* Header */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-soft px-2.5 py-0.5 text-xs font-semibold text-ink">
            {emoji} {typeLabel}
          </span>
          {place.is_featured && (
            <span className="rounded-full bg-soft px-2.5 py-0.5 text-[10px] font-semibold text-ink">
              Featured
            </span>
          )}
        </div>

        <h1 className="text-3xl font-semibold tracking-tight text-ink">
          {place.name}
        </h1>

        <div className="flex flex-wrap items-center gap-4 text-sm text-ink-soft">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-ink-mute" />
            {place.area}, {place.city_name}
          </span>
          <span className="rounded-md bg-soft px-2.5 py-0.5 text-xs font-semibold text-ink">
            Budget: {place.price_range}
          </span>
        </div>
      </section>

      {/* Supabase Storage Photo (with fallback) */}
      <GuideImage
        src={place.image_url}
        alt={place.name}
        emoji={emoji}
        subtitle={`${place.area}, ${place.city_name}`}
        className="h-64 w-full rounded-lg border border-line sm:h-80"
      />

      {/* Description & Map Link */}
      <section className="space-y-5 rounded-lg border border-line bg-white p-6">
        <p className="text-base leading-relaxed text-ink">
          {place.description}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <a
            href={place.map_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-lg bg-ink-soft px-5 py-2.5 text-sm font-semibold text-white hover:bg-ink"
          >
            <ExternalLink className="h-4 w-4" />
            <span>Open in Google Maps</span>
          </a>
          <Link
            href={`/search?city=${place.city_name.toLowerCase()}&q=${encodeURIComponent(place.area)}`}
            className="inline-flex items-center gap-2 rounded-lg border border-line bg-soft px-4 py-2.5 text-sm font-semibold text-ink hover:bg-soft"
          >
            Find nearby rentals
          </Link>
        </div>
      </section>

      {/* Student Discount Shops */}
      {nearbyShops.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-ink">
              <TicketPercent className="h-5 w-5 text-emerald-700" />
              <span>Student Discount Shops Nearby</span>
            </h2>
            <Link
              href="/guide/shops"
              className="text-sm font-semibold text-emerald-700 hover:text-emerald-700"
            >
              All shops →
            </Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            {nearbyShops.map((shop) => (
              <ShopDiscountCard key={shop.id} shop={shop} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function PlacePage({ params }: PlacePageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
          <div className="h-8 w-48 animate-pulse rounded-lg bg-line" />
          <div className="h-72 animate-pulse rounded-lg bg-line" />
          <div className="h-40 animate-pulse rounded-lg bg-line" />
        </div>
      }
    >
      <PlaceDetailContent params={params} />
    </Suspense>
  );
}
