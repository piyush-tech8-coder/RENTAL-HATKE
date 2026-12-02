import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Fuel,
  Gauge,
  IdCard,
  MapPin,
  Shield,
  Star,
  Users,
} from "lucide-react";
import { ListingActions } from "@/components/listing/ListingActions";
import PhotoGallery from "@/components/listing/PhotoGallery";
import PolicyBadge from "@/components/listing/PolicyBadge";
import ProviderPriceTable from "@/components/listing/ProviderPriceTable";
import { getListingUserPreferences } from "@/lib/data/account";
import { getListingDetail } from "@/lib/data/listing";
import { formatINR } from "@/lib/utils/format";

type ListingPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params,
}: ListingPageProps): Promise<Metadata> {
  const { slug } = await params;
  const listing = await getListingDetail(slug);
  if (!listing) {
    return { title: "Listing Not Found" };
  }
  return {
    title: `${listing.title} (${listing.area}, ${listing.cityName})`,
    description: `Compare ${listing.providerQuotes.length} verified providers for ${listing.title} in ${listing.area}, ${listing.cityName}. Check deposit, damage rules, and total price.`,
  };
}

async function ListingDetailContent({ params }: ListingPageProps) {
  await connection();
  const { slug } = await params;
  const listing = await getListingDetail(slug);

  if (!listing) {
    notFound();
  }

  const {
    id,
    title,
    area,
    cityName,
    categoryName,
    unitLabel,
    description,
    photos,
    amenities,
    maxGuests,
    ratingAvg,
    reviewCount,
    providerQuotes,
    policy,
    reviews,
    dataSource,
    generatedAtMs,
  } = listing;

  const userPrefs =
    dataSource === "supabase"
      ? await getListingUserPreferences(id)
      : { isSignedIn: false, isSaved: false, alert: null };

  const cheapestPrice = providerQuotes[0]?.totalPrice;

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-6 sm:px-6 sm:py-8">
      {/* Breadcrumb + Data source badge */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/search"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-brand"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to comparison results
        </Link>
        <span className="rounded-full bg-soft px-3 py-1 text-xs font-medium text-ink-soft">
          {dataSource === "supabase" ? "Live DB" : "Offline Preview"}
        </span>
      </div>

      {/* Header + Photo Gallery */}
      <section className="space-y-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-xl bg-soft px-2.5 py-0.5 font-semibold text-ink">
                {categoryName}
              </span>
              <span className="inline-flex items-center gap-1 text-ink-soft">
                <MapPin className="h-3.5 w-3.5 text-ink-mute" />
                {area}, {cityName}
              </span>
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              {title}
            </h1>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-line bg-soft px-3 py-1 text-xs font-semibold text-ink">
                <Star className="h-3.5 w-3.5 fill-ink text-ink-soft" />
                {ratingAvg.toFixed(1)} ({reviewCount} reviews)
              </span>
              <PolicyBadge label="Capacity" value={`Up to ${maxGuests}`} />
              <PolicyBadge
                label="Security Deposit"
                value={
                  policy.depositAmount === 0
                    ? "₹0"
                    : formatINR(policy.depositAmount)
                }
                tone={policy.depositAmount === 0 ? "success" : "default"}
              />
            </div>
          </div>

          {cheapestPrice !== undefined && (
            <div className="rounded-2xl border border-line bg-soft px-4 py-3 text-left sm:text-right">
              <p className="text-xs font-medium text-emerald-700">
                Best total price
              </p>
              <p className="text-2xl font-semibold text-emerald-700">
                {formatINR(cheapestPrice)}
                <span className="text-xs font-normal text-emerald-700">
                  /{unitLabel}
                </span>
              </p>
            </div>
          )}
        </div>

        <PhotoGallery photos={photos} title={title} />

        <ListingActions
          listingId={id}
          listingSlug={slug}
          cheapestPrice={cheapestPrice}
          unitLabel={unitLabel}
          dataSource={dataSource}
          initialPrefs={userPrefs}
        />
      </section>

      {/* Price Comparison Table */}
      <section className="space-y-3">
        <div>
          <h2 className="text-xl font-semibold text-ink">
            Compare Provider Prices
          </h2>
          <p className="text-sm text-ink-soft">
            Total prices include taxes & fees. Clicking &ldquo;Book&rdquo; logs a tracked
            affiliate click via <code>/api/go</code> and takes you to the provider.
          </p>
        </div>
        <ProviderPriceTable
          quotes={providerQuotes}
          unitLabel={unitLabel}
          nowMs={generatedAtMs}
        />
      </section>

      {/* Overview & Amenities */}
      <section className="grid gap-6 md:grid-cols-12">
        <div className="space-y-4 rounded-2xl border border-line bg-white p-5 md:col-span-5">
          <h2 className="text-lg font-semibold text-ink">
            Overview & Amenities
          </h2>
          <p className="text-sm leading-relaxed text-ink-soft">{description}</p>
          <div className="flex flex-wrap items-center gap-2 text-xs text-ink-soft">
            <Users className="h-4 w-4 text-ink-mute" />
            <span>Suitable for up to {maxGuests} guests / riders</span>
          </div>
          {amenities.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {amenities.map((amenity) => (
                <span
                  key={amenity}
                  className="inline-flex items-center gap-1 rounded-2xl bg-soft px-2.5 py-1 text-xs font-medium text-ink"
                >
                  <BadgeCheck className="h-3.5 w-3.5 text-emerald-700" />
                  {amenity}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Structured Rental Rules */}
        <div className="space-y-4 rounded-2xl border border-line bg-white p-5 md:col-span-7">
          <h2 className="text-lg font-semibold text-ink">
            Rental Rules & Policies
          </h2>
          <dl className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1 rounded-2xl bg-soft p-3.5">
              <dt className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                <Shield className="h-4 w-4 text-ink" />
                Deposit Policy
              </dt>
              <dd className="text-xs leading-relaxed text-ink-soft">
                {policy.depositNotes}
              </dd>
            </div>

            <div className="space-y-1 rounded-2xl bg-soft p-3.5">
              <dt className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                <AlertTriangle className="h-4 w-4 text-ink-soft" />
                Damage Policy
              </dt>
              <dd className="text-xs leading-relaxed text-ink-soft">
                {policy.damagePolicy}
              </dd>
            </div>

            <div className="space-y-1 rounded-2xl bg-soft p-3.5">
              <dt className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                <Fuel className="h-4 w-4 text-ink-soft" />
                Fuel Policy
              </dt>
              <dd className="text-xs leading-relaxed text-ink-soft">
                {policy.fuelPolicy}
              </dd>
            </div>

            <div className="space-y-1 rounded-2xl bg-soft p-3.5">
              <dt className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                <Gauge className="h-4 w-4 text-emerald-700" />
                KM Limit
              </dt>
              <dd className="text-xs leading-relaxed text-ink-soft">
                {policy.kmLimit}
              </dd>
            </div>

            <div className="space-y-1 rounded-2xl bg-soft p-3.5 sm:col-span-2">
              <dt className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                <IdCard className="h-4 w-4 text-ink-soft" />
                ID & Check-in Notes
              </dt>
              <dd className="text-xs leading-relaxed text-ink-soft">
                {policy.idRequirements} · {policy.checkInOutNotes}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Reviews */}
      {reviews.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-ink">Renter Reviews</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="space-y-2 rounded-2xl border border-line bg-white p-4"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-ink">
                    {rev.authorName}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-ink">
                    <Star className="h-3.5 w-3.5 fill-ink text-ink-mute" />
                    {rev.rating}/5
                  </span>
                </div>
                <p className="text-sm text-ink-soft">{rev.comment}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function ListingPage({ params }: ListingPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
          <div className="h-8 w-48 animate-pulse rounded-2xl bg-line" />
          <div className="h-80 animate-pulse rounded-2xl bg-line" />
          <div className="h-56 animate-pulse rounded-2xl bg-line" />
        </div>
      }
    >
      <ListingDetailContent params={params} />
    </Suspense>
  );
}
