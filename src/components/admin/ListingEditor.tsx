"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { btnGhost, btnPrimary, cardCls, inputCls, labelCls, postJson } from "@/components/admin/ui";

export interface EditorListing {
  id: string;
  slug: string;
  cityId: string;
  categoryId: string;
  title: string;
  area: string;
  description: string;
  amenities: string;
  maxGuests: number;
  isActive: boolean;
  photos: string[];
}

export interface EditorPrice {
  providerListingId: string;
  providerId: string;
  vendorName: string;
  bookingUrl: string;
  basePrice: number;
  taxesAndFees: number;
  deposit: number;
  freeCancellation: boolean;
  cancellationPolicy: string;
}

interface Props {
  listing: EditorListing | null;
  cities: { id: string; name: string }[];
  categories: { id: string; name: string }[];
  vendors: { id: string; name: string }[];
  prices: EditorPrice[];
}

const BLANK_PRICE = {
  providerId: "",
  bookingUrl: "",
  basePrice: "",
  taxesAndFees: "0",
  deposit: "0",
  freeCancellation: true,
  cancellationPolicy: "",
};

type Notice = { ok: boolean; text: string } | null;

/** Create or edit a listing: details, photos and each vendor's price. */
export function ListingEditor({ listing, cities, categories, vendors, prices }: Props) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    cityId: listing?.cityId ?? cities[0]?.id ?? "",
    categoryId: listing?.categoryId ?? categories[0]?.id ?? "",
    title: listing?.title ?? "",
    area: listing?.area ?? "",
    description: listing?.description ?? "",
    amenities: listing?.amenities ?? "",
    maxGuests: listing?.maxGuests ?? 2,
    isActive: listing?.isActive ?? true,
  });
  const [detailsMsg, setDetailsMsg] = useState<Notice>(null);
  const [photoMsg, setPhotoMsg] = useState<Notice>(null);
  const [priceMsg, setPriceMsg] = useState<Notice>(null);
  const [price, setPrice] = useState(BLANK_PRICE);
  const [busy, setBusy] = useState<string | null>(null);

  async function saveDetails(e: FormEvent) {
    e.preventDefault();
    setBusy("details");
    setDetailsMsg(null);
    const res = await postJson<{ id?: string }>("/api/admin/listings", { ...form, id: listing?.id });
    setBusy(null);
    if (!res.ok) return setDetailsMsg({ ok: false, text: res.data.error ?? "Could not save." });
    if (!listing && res.data.id) {
      router.replace(`/admin/listings/${res.data.id}`);
      return;
    }
    setDetailsMsg({ ok: true, text: "Saved." });
    router.refresh();
  }

  async function uploadPhotos(files: FileList | null) {
    if (!listing || !files || files.length === 0) return;
    setBusy("photos");
    setPhotoMsg(null);
    const body = new FormData();
    Array.from(files).forEach((f) => body.append("files", f));
    try {
      const res = await fetch(`/api/admin/listings/${listing.id}/photos`, { method: "POST", body });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) setPhotoMsg({ ok: false, text: data.error ?? "Upload failed." });
      else {
        setPhotoMsg({ ok: true, text: "Photos added." });
        router.refresh();
      }
    } catch {
      setPhotoMsg({ ok: false, text: "Network error." });
    }
    if (fileRef.current) fileRef.current.value = "";
    setBusy(null);
  }

  async function removePhoto(url: string) {
    if (!listing) return;
    setBusy("photos");
    const res = await fetch(`/api/admin/listings/${listing.id}/photos`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url }),
    });
    setBusy(null);
    if (res.ok) router.refresh();
    else setPhotoMsg({ ok: false, text: "Could not remove the photo." });
  }

  async function savePrice(e: FormEvent) {
    e.preventDefault();
    if (!listing) return;
    setBusy("price");
    setPriceMsg(null);
    const res = await postJson(`/api/admin/listings/${listing.id}/prices`, price);
    setBusy(null);
    if (!res.ok) return setPriceMsg({ ok: false, text: res.data.error ?? "Could not save the price." });
    setPriceMsg({ ok: true, text: "Price saved. It is live on the site now." });
    setPrice(BLANK_PRICE);
    router.refresh();
  }

  async function hidePrice(providerListingId: string) {
    if (!listing) return;
    setBusy("price");
    const res = await fetch(`/api/admin/listings/${listing.id}/prices?pl=${providerListingId}`, { method: "DELETE" });
    setBusy(null);
    if (res.ok) router.refresh();
    else setPriceMsg({ ok: false, text: "Could not remove that price." });
  }

  const noticeCls = (n: Notice) => (n?.ok ? "text-emerald-700" : "text-rose-700");

  return (
    <div className="space-y-6">
      {/* 1. Details */}
      <form onSubmit={saveDetails} className={`${cardCls} space-y-4`}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-neutral-900">1. Details</h2>
          {listing && (
            <Link href={`/listings/${listing.slug}`} target="_blank" className="text-xs font-semibold text-neutral-900 underline underline-offset-2">
              View on site
            </Link>
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={labelCls}>
            City
            <select className={inputCls} value={form.cityId} onChange={(e) => setForm({ ...form, cityId: e.target.value })}>
              {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label className={labelCls}>
            Category
            <select className={inputCls} value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label className={labelCls}>
            Title
            <input className={inputCls} required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Royal Enfield Classic 350" />
          </label>
          <label className={labelCls}>
            Area / neighbourhood
            <input className={inputCls} required value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} placeholder="e.g. Rajarampuri" />
          </label>
        </div>
        <label className={labelCls}>
          Description
          <textarea className={inputCls} rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={labelCls}>
            Features (comma separated)
            <input className={inputCls} value={form.amenities} onChange={(e) => setForm({ ...form, amenities: e.target.value })} placeholder="Helmet included, Free pickup" />
          </label>
          <label className={labelCls}>
            Max riders / guests
            <input type="number" min={1} max={20} className={inputCls} value={form.maxGuests} onChange={(e) => setForm({ ...form, maxGuests: Number(e.target.value) })} />
          </label>
        </div>
        <label className="flex items-center gap-2 text-sm text-neutral-700">
          <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
          Visible on the site
        </label>
        <div className="flex items-center gap-3">
          <button className={btnPrimary} disabled={busy === "details"}>{busy === "details" ? "Saving…" : listing ? "Save details" : "Create listing"}</button>
          {detailsMsg && <span className={`text-xs font-medium ${noticeCls(detailsMsg)}`}>{detailsMsg.text}</span>}
        </div>
      </form>

      {!listing && <p className="text-sm text-neutral-500">Save the details first, then you can add photos and vendor prices.</p>}

      {/* 2. Photos */}
      {listing && (
        <section className={`${cardCls} space-y-4`}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-neutral-900">2. Photos</h2>
            <label className={`${btnGhost} cursor-pointer`}>
              <ImagePlus className="h-4 w-4" /> Add photos
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" disabled={busy === "photos"} onChange={(e) => void uploadPhotos(e.target.files)} />
            </label>
          </div>
          <p className="text-xs text-neutral-500">JPG, PNG or WebP, up to 5 MB each, 12 photos max. The first photo is the cover.</p>
          {photoMsg && <p className={`text-xs font-medium ${noticeCls(photoMsg)}`}>{photoMsg.text}</p>}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {listing.photos.map((p, i) => (
              <div key={p} className="group relative aspect-square overflow-hidden rounded-lg border border-neutral-200 bg-neutral-100">
                <Image src={p} alt={`Photo ${i + 1}`} fill unoptimized className="object-cover" />
                {i === 0 && <span className="absolute left-2 top-2 rounded-full bg-[#c8ff3d] px-2 py-0.5 text-[10px] font-bold text-neutral-900">Cover</span>}
                <button type="button" aria-label="Remove photo" disabled={busy === "photos"} onClick={() => void removePhoto(p)} className="absolute right-2 top-2 rounded-full bg-white/90 p-1.5 text-neutral-700 opacity-0 transition hover:text-rose-700 group-hover:opacity-100 focus:opacity-100">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            {listing.photos.length === 0 && <p className="col-span-full text-sm text-neutral-500">No photos yet.</p>}
          </div>
        </section>
      )}

      {/* 3. Prices */}
      {listing && (
        <section className={`${cardCls} space-y-4`}>
          <h2 className="text-base font-semibold text-neutral-900">3. Vendor prices</h2>
          <p className="text-xs text-neutral-500">Add the same listing with several vendors and the site compares them automatically. Saving a price again for the same vendor updates it.</p>

          {prices.length > 0 && (
            <div className="overflow-x-auto rounded-lg border border-neutral-200">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
                  <tr><th className="px-3 py-2">Vendor</th><th className="px-3 py-2">Total</th><th className="px-3 py-2">Deposit</th><th className="px-3 py-2" /></tr>
                </thead>
                <tbody>
                  {prices.map((p) => (
                    <tr key={p.providerListingId} className="border-b border-neutral-100 last:border-0">
                      <td className="px-3 py-2 font-medium text-neutral-900">{p.vendorName}</td>
                      <td className="px-3 py-2">₹{(p.basePrice + p.taxesAndFees).toLocaleString("en-IN")}</td>
                      <td className="px-3 py-2">₹{p.deposit.toLocaleString("en-IN")}</td>
                      <td className="space-x-2 px-3 py-2 text-right">
                        <button type="button" className={btnGhost} onClick={() => setPrice({ providerId: p.providerId, bookingUrl: p.bookingUrl, basePrice: String(p.basePrice), taxesAndFees: String(p.taxesAndFees), deposit: String(p.deposit), freeCancellation: p.freeCancellation, cancellationPolicy: p.cancellationPolicy })}>Update</button>
                        <button type="button" className={btnGhost} disabled={busy === "price"} onClick={() => void hidePrice(p.providerListingId)}>Remove</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <form onSubmit={savePrice} className="grid gap-3 sm:grid-cols-2">
            <label className={labelCls}>
              Vendor
              <select className={inputCls} required value={price.providerId} onChange={(e) => setPrice({ ...price, providerId: e.target.value })}>
                <option value="">Choose a vendor…</option>
                {vendors.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
              </select>
            </label>
            <label className={labelCls}>
              Booking link
              <input className={inputCls} required value={price.bookingUrl} onChange={(e) => setPrice({ ...price, bookingUrl: e.target.value })} placeholder="https://…" />
            </label>
            <label className={labelCls}>
              Base price (₹)
              <input className={inputCls} required inputMode="decimal" value={price.basePrice} onChange={(e) => setPrice({ ...price, basePrice: e.target.value })} />
            </label>
            <label className={labelCls}>
              Taxes and fees (₹)
              <input className={inputCls} inputMode="decimal" value={price.taxesAndFees} onChange={(e) => setPrice({ ...price, taxesAndFees: e.target.value })} />
            </label>
            <label className={labelCls}>
              Refundable deposit (₹)
              <input className={inputCls} inputMode="decimal" value={price.deposit} onChange={(e) => setPrice({ ...price, deposit: e.target.value })} />
            </label>
            <label className={labelCls}>
              Cancellation policy
              <input className={inputCls} value={price.cancellationPolicy} onChange={(e) => setPrice({ ...price, cancellationPolicy: e.target.value })} placeholder="Free cancellation up to 12 hrs before" />
            </label>
            <label className="flex items-center gap-2 text-sm text-neutral-700 sm:col-span-2">
              <input type="checkbox" checked={price.freeCancellation} onChange={(e) => setPrice({ ...price, freeCancellation: e.target.checked })} />
              Free cancellation
            </label>
            <div className="flex items-center gap-3 sm:col-span-2">
              <button className={btnPrimary} disabled={busy === "price"}>{busy === "price" ? "Saving…" : "Save price"}</button>
              {priceMsg && <span className={`text-xs font-medium ${noticeCls(priceMsg)}`}>{priceMsg.text}</span>}
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
