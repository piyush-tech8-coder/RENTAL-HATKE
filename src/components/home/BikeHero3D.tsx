"use client";

import dynamic from "next/dynamic";

const BikeScene = dynamic(() => import("@/components/home/BikeScene"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center">
      <span className="h-2 w-2 animate-ping rounded-full bg-neutral-900" />
    </div>
  ),
});

/** Lazy-loaded 3D motorbike so Three.js never blocks the first paint. */
export function BikeHero3D() {
  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl border border-neutral-200 bg-gradient-to-b from-white to-neutral-100 sm:aspect-[5/4]">
      <BikeScene />
      <span className="pointer-events-none absolute bottom-3 left-4 text-[11px] font-medium uppercase tracking-widest text-neutral-400">
        Drag to rotate
      </span>
      <span className="pointer-events-none absolute right-4 top-4 rounded-full bg-[#c8ff3d] px-2.5 py-1 text-[11px] font-bold text-neutral-900">
        Bikes first
      </span>
    </div>
  );
}
