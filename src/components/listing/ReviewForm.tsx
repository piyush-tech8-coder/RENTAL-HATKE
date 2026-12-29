"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Camera, Loader2, Star, X } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/client";

const MAX_PHOTOS = 3;
const MAX_BYTES = 5 * 1024 * 1024;

interface Preview {
  file: File;
  url: string;
}

/** Signed-in renters can leave a star rating, a comment and up to 3 photos. Reviews are moderated. */
export function ReviewForm({ listingId, slug }: { listingId: string; slug: string }) {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [rating, setRating] = useState(0);
  const [name, setName] = useState("");
  const [comment, setComment] = useState("");
  const [photos, setPhotos] = useState<Preview[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      queueMicrotask(() => setSignedIn(false));
      return;
    }
    let active = true;
    void createClient()
      .auth.getUser()
      .then(({ data }) => {
        if (active) setSignedIn(Boolean(data.user));
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => photos.forEach((p) => URL.revokeObjectURL(p.url));
    // Only on unmount; individual previews are revoked when removed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function addFiles(list: FileList | null) {
    if (!list) return;
    const next = [...photos];
    for (const file of Array.from(list)) {
      if (next.length >= MAX_PHOTOS) {
        setMsg({ ok: false, text: `You can add up to ${MAX_PHOTOS} photos.` });
        break;
      }
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        setMsg({ ok: false, text: "Only JPG, PNG or WebP photos are allowed." });
        continue;
      }
      if (file.size > MAX_BYTES) {
        setMsg({ ok: false, text: "Each photo must be 5 MB or smaller." });
        continue;
      }
      next.push({ file, url: URL.createObjectURL(file) });
    }
    setPhotos(next);
  }

  function removePhoto(i: number) {
    URL.revokeObjectURL(photos[i].url);
    setPhotos(photos.filter((_, idx) => idx !== i));
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (rating < 1) return setMsg({ ok: false, text: "Tap the stars to rate." });
    setBusy(true);
    setMsg(null);
    const body = new FormData();
    body.set("listingId", listingId);
    body.set("rating", String(rating));
    body.set("comment", comment);
    body.set("authorName", name);
    photos.forEach((p) => body.append("files", p.file));
    try {
      const res = await fetch("/api/reviews", { method: "POST", body });
      const data = (await res.json().catch(() => ({}))) as { error?: string; message?: string };
      if (!res.ok) {
        setMsg({ ok: false, text: data.error ?? "Could not submit your review." });
      } else {
        setMsg({ ok: true, text: data.message ?? "Thanks! Your review will appear after a quick check." });
        photos.forEach((p) => URL.revokeObjectURL(p.url));
        setPhotos([]);
        setRating(0);
        setComment("");
      }
    } catch {
      setMsg({ ok: false, text: "Network error. Please try again." });
    }
    setBusy(false);
  }

  if (signedIn === null) return <div className="h-24 animate-pulse rounded-lg bg-neutral-100" />;

  if (!signedIn) {
    return (
      <div className="rounded-lg border border-dashed border-neutral-300 p-5 text-center text-sm text-neutral-600">
        <Link href={`/auth/login?next=/listings/${slug}`} className="font-semibold text-neutral-900 underline underline-offset-2">
          Sign in
        </Link>{" "}
        to share your experience and add photos.
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-lg border border-neutral-200 bg-white p-5">
      <div>
        <h3 className="text-base font-semibold text-neutral-900">Rented this? Tell others.</h3>
        <p className="text-xs text-neutral-500">Photos of the bike, the pickup or the receipt build trust. Reviews appear after a quick check.</p>
      </div>

      <div role="radiogroup" aria-label="Rating" className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => setRating(n)} className="rounded p-1 transition active:scale-90">
            <Star className={`h-7 w-7 ${n <= rating ? "fill-[#c8ff3d] text-neutral-900" : "text-neutral-300"}`} />
          </button>
        ))}
      </div>

      <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="Your name (optional)" className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm outline-none focus:border-neutral-900" />
      <textarea value={comment} onChange={(e) => setComment(e.target.value)} required minLength={10} maxLength={1000} rows={3} placeholder="How was the price, pickup and the bike?" className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm outline-none focus:border-neutral-900" />

      <div className="flex flex-wrap items-center gap-3">
        {photos.map((p, i) => (
          <div key={p.url} className="relative h-20 w-20 overflow-hidden rounded-lg border border-neutral-200">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.url} alt={`Selected photo ${i + 1}`} className="h-full w-full object-cover" />
            <button type="button" aria-label="Remove photo" onClick={() => removePhoto(i)} className="absolute right-1 top-1 rounded-full bg-white/90 p-0.5 text-neutral-700 hover:text-rose-700">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
        {photos.length < MAX_PHOTOS && (
          <label className="flex h-20 w-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-neutral-300 text-[11px] font-medium text-neutral-500 transition hover:border-neutral-900 hover:text-neutral-900">
            <Camera className="h-5 w-5" />
            Add photo
            <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
          </label>
        )}
      </div>

      {msg && <p className={`text-xs font-medium ${msg.ok ? "text-emerald-700" : "text-rose-700"}`}>{msg.text}</p>}

      <button disabled={busy} className="inline-flex items-center gap-2 rounded-lg bg-neutral-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-neutral-700 active:scale-95 disabled:opacity-50">
        {busy && <Loader2 className="h-4 w-4 animate-spin" />}
        {busy ? "Submitting…" : "Submit review"}
      </button>
    </form>
  );
}
