"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { MapPin } from "lucide-react";
import { CITY_COOKIE, DEFAULT_CITY, LIVE_CITIES, resolveCity } from "@/lib/cities";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

function readCookie(): string | undefined {
  return document.cookie.split("; ").find((c) => c.startsWith(`${CITY_COOKIE}=`))?.split("=")[1];
}

function writeCookie(slug: string) {
  document.cookie = `${CITY_COOKIE}=${slug}; path=/; max-age=31536000; samesite=lax`;
}

/** Header city switcher, plus a one-time "which city?" prompt for new visitors. */
export function CityPicker() {
  const router = useRouter();
  const [city, setCity] = useState<string>(DEFAULT_CITY.slug);
  const [ask, setAsk] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      const saved = readCookie();
      if (saved) {
        if (active) setCity(resolveCity(saved).slug);
        return;
      }
      // Signed-in users get the city saved on their account.
      if (isSupabaseConfigured()) {
        const { data } = await createClient().auth.getUser();
        const fromAccount = data.user?.user_metadata?.city as string | undefined;
        if (fromAccount && active) {
          const slug = resolveCity(fromAccount).slug;
          writeCookie(slug);
          setCity(slug);
          router.refresh();
          return;
        }
      }
      if (active) setAsk(true);
    }
    void load();
    return () => {
      active = false;
    };
  }, [router]);

  function choose(slug: string) {
    writeCookie(slug);
    setCity(slug);
    setAsk(false);
    if (isSupabaseConfigured()) {
      const supabase = createClient();
      void supabase.auth.getSession().then(({ data }) => {
        if (data.session) void supabase.auth.updateUser({ data: { city: slug } });
      });
    }
    router.refresh();
  }

  return (
    <>
      <label className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-white px-2.5 py-1.5 text-sm font-medium text-neutral-900">
        <MapPin className="h-3.5 w-3.5 text-neutral-500" />
        <span className="sr-only">Your city</span>
        <select value={city} onChange={(e) => choose(e.target.value)} className="bg-transparent outline-none">
          {LIVE_CITIES.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </label>

      {ask && (
        <div className="fixed inset-x-0 bottom-16 z-50 px-4 md:bottom-6">
          <div role="dialog" aria-label="Choose your city" className="mx-auto max-w-sm rounded-xl border border-neutral-200 bg-white p-5 shadow-xl">
            <p className="text-base font-semibold text-neutral-900">Where are you riding?</p>
            <p className="mt-1 text-sm text-neutral-500">We’ll show rentals and a guide for your city.</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {LIVE_CITIES.map((c) => (
                <button key={c.slug} type="button" onClick={() => choose(c.slug)} className="rounded-full border border-neutral-300 py-2.5 text-sm font-semibold text-neutral-900 transition hover:border-neutral-900 hover:bg-neutral-900 hover:text-white">
                  {c.name}
                </button>
              ))}
            </div>
            <p className="mt-3 text-center text-xs text-neutral-500">More cities soon.</p>
          </div>
        </div>
      )}
    </>
  );
}
