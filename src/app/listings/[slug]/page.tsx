import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import Image from "next/image";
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
import { ReviewForm } from "@/components/listing/ReviewForm";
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
          className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral-600 hover:text-neutral-500"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to comparison results
        </Link>
        <span className="rounded-full bg-neutral-100 px-3 py-1 text-xs font-medium text-neutral-600">
          {dataSource === "supabase" ? "Live DB" : "Offline Preview"}
        </span>
      </div>

      {/* Header + Photo Gallery */}
      <section className="space-y-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-md bg-neutral-100 px-2.5 py-0.5 font-semibold text-neutral-900">
                {categoryName}
              </span>
              <span className="inline-flex items-center gap-1 text-neutral-600">
                <MapPin className="h-3.5 w-3.5 text-neutral-400" />
                {area}, {cityName}
              </span>
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-neutral-900 sm:text-3xl">
              {title}
            </h1>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1 text-xs font-semibold text-neutral-900">
                <Star className="h-3.5 w-3.5 fill-neutral-900 text-neutral-500" />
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
            <div className="rounded-lg border border-neutral-300 bg-neutral-100 px-4 py-3 text-left sm:text-right">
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
          <h2 className="text-xl font-semibold text-neutral-900">
            Compare Provider Prices
          </h2>
          <p className="text-sm text-neutral-600">
            Total prices include taxes & fees. Clicking &ldquo;Book&rdquo; logs a tracked
            affiliate click via <code>/api/go</code> and takes you to the provider.
          </p>
        </div>
        <ProviderPriceTable
          quotes={providerQuotes}
          unitLabel={unitLabel}
          nowMs={generatedAtMs}
          listingTitle={title}
        />
      </section>

      {/* Overview & Amenities */}
      <section className="grid gap-6 md:grid-cols-12">
        <div className="space-y-4 rounded-lg border border-neutral-200 bg-white p-5 md:col-span-5">
          <h2 className="text-lg font-semibold text-neutral-900">
            Overview & Amenities
          </h2>
          <p className="text-sm leading-relaxed text-neutral-600">{description}</p>
          <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-600">
            <Users className="h-4 w-4 text-neutral-400" />
            <span>Suitable for up to {maxGuests} guests / riders</span>
          </div>
          {amenities.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {amenities.map((amenity) => (
                <span
                  key={amenity}
                  className="inline-flex items-center gap-1 rounded-lg bg-neutral-100 px-2.5 py-1 text-xs font-medium text-neutral-700"
                >
                  <BadgeCheck className="h-3.5 w-3.5 text-emerald-700" />
                  {amenity}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Structured Rental Rules */}
        <div className="space-y-4 rounded-lg border border-neutral-200 bg-white p-5 md:col-span-7">
          <h2 className="text-lg font-semibold text-neutral-900">
            Rental Rules & Policies
          </h2>
          <dl className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1 rounded-lg bg-neutral-50 p-3.5">
              <dt className="flex items-center gap-1.5 text-xs font-semibold text-neutral-700">
                <Shield className="h-4 w-4 text-neutral-900" />
                Deposit Policy
              </dt>
              <dd className="text-xs leading-relaxed text-neutral-600">
                {policy.depositNotes}
              </dd>
            </div>

            <div className="space-y-1 rounded-lg bg-neutral-50 p-3.5">
              <dt className="flex items-center gap-1.5 text-xs font-semibold text-neutral-700">
                <AlertTriangle className="h-4 w-4 text-neutral-600" />
                Damage Policy
              </dt>
              <dd className="text-xs leading-relaxed text-neutral-600">
                {policy.damagePolicy}
              </dd>
            </div>

            <div className="space-y-1 rounded-lg bg-neutral-50 p-3.5">
              <dt className="flex items-center gap-1.5 text-xs font-semibold text-neutral-700">
                <Fuel className="h-4 w-4 text-neutral-600" />
                Fuel Policy
              </dt>
              <dd className="text-xs leading-relaxed text-neutral-600">
                {policy.fuelPolicy}
              </dd>
            </div>

            <div className="space-y-1 rounded-lg bg-neutral-50 p-3.5">
              <dt className="flex items-center gap-1.5 text-xs font-semibold text-neutral-700">
                <Gauge className="h-4 w-4 text-emerald-700" />
                KM Limit
              </dt>
              <dd className="text-xs leading-relaxed text-neutral-600">
                {policy.kmLimit}
              </dd>
            </div>

            <div className="space-y-1 rounded-lg bg-neutral-50 p-3.5 sm:col-span-2">
              <dt className="flex items-center gap-1.5 text-xs font-semibold text-neutral-700">
                <IdCard className="h-4 w-4 text-neutral-600" />
                ID & Check-in Notes
              </dt>
              <dd className="text-xs leading-relaxed text-neutral-600">
                {policy.idRequirements} · {policy.checkInOutNotes}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Reviews */}
      {(reviews.length > 0 || dataSource === "supabase") && (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-neutral-900">Renter Reviews</h2>
          {reviews.length === 0 && (
            <p className="text-sm text-neutral-500">No reviews yet. Be the first to share your experience.</p>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="space-y-2 rounded-lg border border-neutral-200 bg-white p-4"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-neutral-900">
                    {rev.authorName}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-neutral-700">
                    <Star className="h-3.5 w-3.5 fill-neutral-900 text-neutral-400" />
                    {rev.rating}/5
                  </span>
                </div>
                <p className="text-sm text-neutral-600">{rev.comment}</p>
                {rev.photos.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {rev.photos.map((p, i) => (
                      <a key={p} href={p} target="_blank" rel="noreferrer" className="relative h-20 w-20 overflow-hidden rounded-lg border border-neutral-200 bg-neutral-100">
                        <Image src={p} alt={`Photo ${i + 1} from ${rev.authorName}'s review`} fill unoptimized className="object-cover" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
          {dataSource === "supabase" && <ReviewForm listingId={id} slug={slug} />}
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
          <div className="h-8 w-48 animate-pulse rounded-lg bg-neutral-200" />
          <div className="h-80 animate-pulse rounded-lg bg-neutral-200" />
          <div className="h-56 animate-pulse rounded-lg bg-neutral-200" />
        </div>
      }
    >
      <ListingDetailContent params={params} />
    </Suspense>
  );
}
