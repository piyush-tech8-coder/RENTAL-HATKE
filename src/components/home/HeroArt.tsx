import { Bike, Building2, Tent, Sparkles, Star } from "lucide-react";

/** Decorative, colourful hero collage: three floating rental cards and sticker chips. */
export function HeroArt() {
  return (
    <div aria-hidden="true" className="relative mx-auto h-[260px] w-full max-w-[460px] sm:h-[380px]">
      <div className="absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-sun/50 blur-2xl sm:h-80 sm:w-80" />

      {/* Stay */}
      <div
        className="float absolute left-0 top-6 w-40 rotate-[-6deg] rounded-3xl bg-white p-3 shadow-[0_20px_40px_-18px_rgba(109,74,255,0.45)] sm:w-52"
        style={{ ["--r" as string]: "-6deg" }}
      >
        <div className="flex h-24 items-center justify-center rounded-2xl bg-gradient-to-br from-grape to-sky text-white sm:h-28">
          <Building2 className="h-10 w-10" strokeWidth={1.6} />
        </div>
        <p className="mt-3 text-sm font-semibold text-ink">Koregaon Park stay</p>
        <p className="text-xs text-ink-soft">
          <span className="text-base font-bold text-brand">₹2,184</span> / night
        </p>
      </div>

      {/* Bike */}
      <div
        className="float-slow absolute right-0 top-0 w-36 rotate-[5deg] rounded-3xl bg-white p-3 shadow-[0_20px_40px_-18px_rgba(232,68,26,0.45)] sm:w-48"
        style={{ ["--r" as string]: "5deg" }}
      >
        <div className="flex h-20 items-center justify-center rounded-2xl bg-gradient-to-br from-brand to-sun text-white sm:h-24">
          <Bike className="h-9 w-9" strokeWidth={1.6} />
        </div>
        <p className="mt-3 text-sm font-semibold text-ink">Himalayan 411</p>
        <p className="text-xs text-ink-soft">
          <span className="text-base font-bold text-brand">₹1,350</span> / day
        </p>
      </div>

      {/* Tent */}
      <div
        className="float absolute bottom-0 left-16 hidden w-44 sm:block rotate-[3deg] rounded-3xl bg-white p-3 shadow-[0_20px_40px_-18px_rgba(25,195,160,0.5)] sm:left-24 sm:w-52"
        style={{ ["--r" as string]: "3deg", animationDelay: "-2s" }}
      >
        <div className="flex h-20 items-center justify-center rounded-2xl bg-gradient-to-br from-mint to-sky text-white sm:h-24">
          <Tent className="h-9 w-9" strokeWidth={1.6} />
        </div>
        <p className="mt-3 text-sm font-semibold text-ink">Pawna camp kit</p>
        <p className="text-xs text-ink-soft">
          <span className="text-base font-bold text-brand">₹699</span> / night
        </p>
      </div>

      {/* Stickers */}
      <span className="float-slow absolute right-4 top-44 inline-flex items-center gap-1 rounded-full bg-sun px-3 py-1.5 text-xs font-bold text-ink shadow-lg sm:right-2">
        <Sparkles className="h-3.5 w-3.5" /> You save ₹168
      </span>
      <span className="float absolute bottom-2 right-8 inline-flex items-center gap-1 rounded-full bg-ink px-3 py-1.5 text-xs font-semibold text-white shadow-lg sm:bottom-14 sm:right-0">
        <Star className="h-3.5 w-3.5 fill-sun text-sun" /> 4.8 loved
      </span>
    </div>
  );
}
