"use client";

import Image from "next/image";
import { useState } from "react";

interface GuideImageProps {
  src: string | null;
  alt: string;
  emoji: string;
  subtitle?: string;
  className?: string;
}

/**
 * Displays a local guide or shop photo loaded from the Supabase Storage `guide-media` bucket.
 * Gracefully falls back to a clean visual card if Storage isn't populated or offline.
 */
export function GuideImage({
  src,
  alt,
  emoji,
  subtitle,
  className = "h-44 w-full",
}: GuideImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-1.5 bg-soft text-center ${className}`}
      >
        <span className="text-4xl" aria-hidden="true">
          {emoji}
        </span>
        {subtitle && (
          <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-medium text-ink-soft ring-1 ring-line/80">
            {subtitle}
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-soft ${className}`}
      style={{ position: "relative" }}
    >
      <Image
        src={src}
        alt={alt}
        fill
        unoptimized
        className="object-cover"
        onError={() => setFailed(true)}
      />
    </div>
  );
}
