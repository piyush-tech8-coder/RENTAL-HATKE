"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Star } from "lucide-react";
import { btnGhost, cardCls, postJson } from "@/components/admin/ui";

export interface PendingReview {
  id: string;
  listingTitle: string;
  listingSlug: string;
  authorName: string;
  rating: number;
  comment: string;
  photos: string[];
  createdAt: string;
}

/** Approve or reject reviews (and their photos) before they go public. */
export function ReviewModeration({ reviews }: { reviews: PendingReview[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function decide(id: string, status: "approved" | "rejected") {
    setBusyId(id);
    setError(null);
    const res = await postJson("/api/admin/reviews", { id, status });
    setBusyId(null);
    if (!res.ok) return setError(res.data.error ?? "Could not update the review.");
    router.refresh();
  }

  if (reviews.length === 0) {
    return <div className={`${cardCls} py-10 text-center text-sm text-neutral-500`}>No reviews waiting. You are all caught up.</div>;
  }

  return (
    <div className="space-y-4">
      {error && <p className="text-sm font-medium text-rose-700">{error}</p>}
      {reviews.map((r) => (
        <article key={r.id} className={`${cardCls} space-y-3`}>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <Link href={`/listings/${r.listingSlug}`} target="_blank" className="font-semibold text-neutral-900 underline-offset-2 hover:underline">
              {r.listingTitle}
            </Link>
            <span className="inline-flex items-center gap-1 font-semibold text-neutral-700">
              <Star className="h-4 w-4 fill-neutral-900 text-neutral-900" /> {r.rating}/5
            </span>
          </div>
          <p className="text-xs text-neutral-500">{r.authorName} · {new Date(r.createdAt).toLocaleDateString("en-IN")}</p>
          <p className="text-sm leading-relaxed text-neutral-700">{r.comment}</p>
          {r.photos.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {r.photos.map((p) => (
                <a key={p} href={p} target="_blank" rel="noreferrer" className="relative h-24 w-24 overflow-hidden rounded-lg border border-neutral-200">
                  <Image src={p} alt="Review photo" fill unoptimized className="object-cover" />
                </a>
              ))}
            </div>
          )}
          <div className="flex gap-2">
            <button disabled={busyId === r.id} className="inline-flex items-center rounded-lg bg-[#c8ff3d] px-4 py-2 text-sm font-semibold text-neutral-900 transition hover:brightness-95 active:scale-95 disabled:opacity-50" onClick={() => void decide(r.id, "approved")}>
              Approve
            </button>
            <button disabled={busyId === r.id} className={btnGhost} onClick={() => void decide(r.id, "rejected")}>Reject</button>
          </div>
        </article>
      ))}
    </div>
  );
}
