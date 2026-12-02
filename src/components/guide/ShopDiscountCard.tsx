import { ExternalLink, MapPin, Tag } from "lucide-react";
import { GuideImage } from "@/components/guide/GuideImage";
import type { ShopWithOffers } from "@/lib/data/guide";

interface ShopDiscountCardProps {
  shop: ShopWithOffers;
}

/**
 * Displays a local partner shop offering student discounts, with Supabase Storage photo,
 * city/area info, Google Maps link, and active student offers.
 */
export function ShopDiscountCard({ shop }: ShopDiscountCardProps) {
  const activeOffers = shop.offers.filter((o) => o.is_active);

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white transition hover:border-brand">
      <GuideImage
        src={shop.image_url}
        alt={shop.name}
        emoji="🎓"
        subtitle={shop.shop_type}
        className="h-36 w-full"
      />

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="rounded-xl bg-soft px-2 py-0.5 text-[10px] font-semibold text-ink-soft">
                {shop.shop_type}
              </span>
              <h3 className="mt-1 text-lg font-semibold text-ink">
                {shop.name}
              </h3>
              <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-ink-soft">
                <MapPin className="h-3 w-3 shrink-0" />
                {shop.area}, {shop.city_name}
              </p>
            </div>
            <a
              href={shop.map_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1 rounded-2xl border border-line bg-soft px-2.5 py-1.5 text-xs font-semibold text-ink hover:bg-soft"
              title="Open shop in Google Maps"
            >
              <span>Map</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          <p className="mt-2 text-xs text-ink-soft">{shop.address}</p>
        </div>

        {activeOffers.length > 0 ? (
          <div className="mt-4 space-y-2.5">
            {activeOffers.map((offer) => (
              <div
                key={offer.id}
                className="rounded-2xl border border-line bg-soft p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                    <Tag className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                    <span>{offer.title}</span>
                  </div>
                  <span className="shrink-0 rounded-full bg-brand px-2.5 py-0.5 text-[10px] font-semibold text-white">
                    {offer.discount_label}
                  </span>
                </div>
                <p className="mt-1 text-xs text-emerald-700">
                  {offer.description}
                </p>
                <p className="mt-1 text-[11px] text-ink-soft">{offer.terms}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-4 text-xs text-ink-mute">
            No active offers listed right now.
          </p>
        )}
      </div>
    </article>
  );
}
