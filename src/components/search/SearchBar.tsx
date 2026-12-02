"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Calendar, MapPin, Search, Tag, Users } from "lucide-react";
import type { Category, City } from "@/types/database";

interface SearchBarProps {
  cities: City[];
  categories: Category[];
  initialValues?: {
    city?: string;
    category?: string;
    q?: string;
    checkIn?: string;
    checkOut?: string;
    guests?: string;
  };
  compact?: boolean;
}

/**
 * Interactive search bar for city, category, dates, guests, and keyword.
 * Submits cleanly via URL query parameters to `/search`.
 */
export function SearchBar({
  cities,
  categories,
  initialValues,
  compact = false,
}: SearchBarProps) {
  const router = useRouter();
  const [city, setCity] = useState(initialValues?.city || "all");
  const [category, setCategory] = useState(initialValues?.category || "all");
  const [q, setQ] = useState(initialValues?.q || "");
  const [checkIn, setCheckIn] = useState(initialValues?.checkIn || "");
  const [checkOut, setCheckOut] = useState(initialValues?.checkOut || "");
  const [guests, setGuests] = useState(initialValues?.guests || "2");

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (city) params.set("city", city);
    if (category && category !== "all") params.set("category", category);
    if (q.trim()) params.set("q", q.trim());
    if (checkIn) params.set("checkIn", checkIn);
    if (checkOut) params.set("checkOut", checkOut);
    if (guests && guests !== "1") params.set("guests", guests);

    router.push(`/search?${params.toString()}`);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={`rounded-[25px] bg-white ${
        compact ? "p-3 sm:p-4" : "p-4 sm:p-6"
      }`}
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12">
        {/* City */}
        <label className="flex flex-col gap-1 lg:col-span-2">
          <span className="flex items-center gap-1 text-xs font-semibold text-ink-soft">
            <MapPin className="h-3.5 w-3.5 text-ink" />
            City
          </span>
          <select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="h-11 rounded-2xl border border-line bg-soft px-3 text-sm font-medium text-ink outline-none focus:border-brand focus:bg-white"
          >
            <option value="all">All India</option>
            {cities.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </label>

        {/* Category */}
        <label className="flex flex-col gap-1 lg:col-span-3">
          <span className="flex items-center gap-1 text-xs font-semibold text-ink-soft">
            <Tag className="h-3.5 w-3.5 text-ink" />
            Category
          </span>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="h-11 rounded-2xl border border-line bg-soft px-3 text-sm font-medium text-ink outline-none focus:border-brand focus:bg-white"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.slug}>
                {cat.name}
              </option>
            ))}
          </select>
        </label>

        {/* Check-in Date */}
        <label className="flex flex-col gap-1 lg:col-span-2">
          <span className="flex items-center gap-1 text-xs font-semibold text-ink-soft">
            <Calendar className="h-3.5 w-3.5 text-ink" />
            Start Date
          </span>
          <input
            type="date"
            value={checkIn}
            onChange={(e) => setCheckIn(e.target.value)}
            className="h-11 rounded-2xl border border-line bg-soft px-3 text-sm text-ink outline-none focus:border-brand focus:bg-white"
          />
        </label>

        {/* Check-out Date */}
        <label className="flex flex-col gap-1 lg:col-span-2">
          <span className="flex items-center gap-1 text-xs font-semibold text-ink-soft">
            <Calendar className="h-3.5 w-3.5 text-ink-mute" />
            End Date
          </span>
          <input
            type="date"
            value={checkOut}
            min={checkIn || undefined}
            onChange={(e) => setCheckOut(e.target.value)}
            className="h-11 rounded-2xl border border-line bg-soft px-3 text-sm text-ink outline-none focus:border-brand focus:bg-white"
          />
        </label>

        {/* Guests / Units */}
        <label className="flex flex-col gap-1 lg:col-span-1">
          <span className="flex items-center gap-1 text-xs font-semibold text-ink-soft">
            <Users className="h-3.5 w-3.5 text-ink" />
            Guests
          </span>
          <select
            value={guests}
            onChange={(e) => setGuests(e.target.value)}
            className="h-11 rounded-2xl border border-line bg-soft px-2.5 text-sm font-medium text-ink outline-none focus:border-brand focus:bg-white"
          >
            <option value="1">1</option>
            <option value="2">2</option>
            <option value="3">3</option>
            <option value="4">4+</option>
          </select>
        </label>

        {/* Submit Button */}
        <div className="flex items-end lg:col-span-2">
          <button
            type="submit"
            className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-brand px-4 text-sm font-semibold text-white transition hover:bg-ink"
          >
            <Search className="h-4 w-4" />
            <span>Compare Prices</span>
          </button>
        </div>
      </div>

      {/* Optional area / keyword filter */}
      {!compact && (
        <div className="mt-3 flex flex-col gap-2 border-t border-line pt-3 sm:flex-row sm:items-center sm:justify-between">
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Optional: search neighborhood or item (e.g. Koregaon Park, Activa, tent)..."
            className="w-full rounded-2xl border border-line bg-soft px-3.5 py-2 text-sm text-ink placeholder:text-ink-mute outline-none focus:border-brand focus:bg-white"
          />
        </div>
      )}
    </form>
  );
}
