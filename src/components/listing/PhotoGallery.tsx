"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";

interface PhotoGalleryProps {
  photos: string[];
  title?: string;
}

/**
 * Responsive photo carousel for the listing detail page.
 * Only renders navigation buttons when more than one photo is present.
 */
export default function PhotoGallery({
  photos,
  title = "Listing photo",
}: PhotoGalleryProps) {
  const [active, setActive] = useState(0);
  if (!photos || photos.length === 0) return null;

  const hasMultiple = photos.length > 1;

  return (
    <div className="space-y-3">
      <div
        className="relative h-64 w-full overflow-hidden rounded-2xl border border-line bg-soft sm:h-80 md:h-96"
        style={{ position: "relative" }}
      >
        <Image
          src={photos[active]}
          alt={`${title} — photo ${active + 1}`}
          fill
          unoptimized
          loading="eager"
          className="object-cover"
        />

        {hasMultiple && (
          <>
            <button
              type="button"
              onClick={() =>
                setActive((active - 1 + photos.length) % photos.length)
              }
              className="absolute top-1/2 left-3 -translate-y-1/2 rounded-full bg-white/90 p-2 text-ink transition hover:bg-white"
              aria-label="Previous photo"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setActive((active + 1) % photos.length)}
              className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full bg-white/90 p-2 text-ink transition hover:bg-white"
              aria-label="Next photo"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <span className="absolute right-3 bottom-3 rounded-full bg-brand/75 px-2.5 py-0.5 text-xs font-medium text-white">
              {active + 1} / {photos.length}
            </span>
          </>
        )}
      </div>

      {hasMultiple && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {photos.map((src, idx) => (
            <button
              key={`${src}-${idx}`}
              type="button"
              onClick={() => setActive(idx)}
              className={`relative h-14 w-20 shrink-0 overflow-hidden rounded-2xl border-2 transition ${
                idx === active
                  ? "border-brand ring-1 ring-brand"
                  : "border-line opacity-75 hover:opacity-100"
              }`}
              style={{ position: "relative" }}
            >
              <Image
                src={src}
                alt={`${title} thumbnail ${idx + 1}`}
                fill
                unoptimized
                className="object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
