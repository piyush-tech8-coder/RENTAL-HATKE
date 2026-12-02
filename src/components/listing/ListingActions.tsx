"use client";

import Link from "next/link";
import { Bell, BellRing, Bookmark, Check, Trash2 } from "lucide-react";
import { useState } from "react";
import type { ListingUserPreferences } from "@/lib/data/account";
import { formatINR } from "@/lib/utils/format";

interface ListingActionsProps {
  listingId: string;
  listingSlug: string;
  cheapestPrice?: number;
  unitLabel: string;
  dataSource: "supabase" | "preview";
  initialPrefs: ListingUserPreferences;
}

/**
 * Interactive Save & Price Alert action bar rendered on `/listings/[slug]`.
 */
export function ListingActions({
  listingId,
  listingSlug,
  cheapestPrice,
  unitLabel,
  dataSource,
  initialPrefs,
}: ListingActionsProps) {
  const [saved, setSaved] = useState(initialPrefs.isSaved);
  const [savingBookmark, setSavingBookmark] = useState(false);

  const suggestedTarget = cheapestPrice
    ? Math.max(100, Math.round((cheapestPrice * 0.9) / 10) * 10)
    : 500;

  const [alertState, setAlertState] = useState(initialPrefs.alert);
  const [targetInput, setTargetInput] = useState(
    String(initialPrefs.alert?.targetPrice ?? suggestedTarget)
  );
  const [showAlertEditor, setShowAlertEditor] = useState(
    Boolean(initialPrefs.alert)
  );
  const [savingAlert, setSavingAlert] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const isLiveSignedIn = dataSource === "supabase" && initialPrefs.isSignedIn;

  async function handleToggleSave() {
    setFeedback(null);
    if (!isLiveSignedIn) {
      setFeedback(
        dataSource === "preview"
          ? "Connect Supabase in .env.local and sign in to save listings permanently."
          : "Please sign in to save listings to your account."
      );
      return;
    }

    setSavingBookmark(true);
    try {
      const res = await fetch("/api/saved", {
        method: saved ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listingId }),
      });
      if (!res.ok) {
        const body = (await res.json()) as { error?: string };
        setFeedback(body.error || "Could not update saved status.");
        return;
      }
      setSaved((prev) => !prev);
      setFeedback(
        !saved ? "Saved to your Account dashboard." : "Removed from saved."
      );
    } catch {
      setFeedback("Network error while saving listing.");
    } finally {
      setSavingBookmark(false);
    }
  }

  async function handleSaveAlert(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);

    if (!isLiveSignedIn) {
      setFeedback(
        dataSource === "preview"
          ? "Connect Supabase in .env.local and sign in to create price alerts."
          : "Please sign in to set a price alert."
      );
      return;
    }

    const parsed = Number(targetInput);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setFeedback("Enter a valid target price in ₹.");
      return;
    }

    setSavingAlert(true);
    try {
      const res = await fetch("/api/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listingId, targetPrice: parsed }),
      });
      const body = (await res.json()) as {
        alert?: { id: string; targetPrice: number; isActive: boolean };
        error?: string;
      };
      if (!res.ok || !body.alert) {
        setFeedback(body.error || "Could not save price alert.");
        return;
      }
      setAlertState(body.alert);
      setFeedback(
        `Price alert active for ${formatINR(body.alert.targetPrice)}/${unitLabel}.`
      );
    } catch {
      setFeedback("Network error while saving alert.");
    } finally {
      setSavingAlert(false);
    }
  }

  async function handleDeleteAlert() {
    if (!alertState || !isLiveSignedIn) return;
    setSavingAlert(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/alerts", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ alertId: alertState.id }),
      });
      if (res.ok) {
        setAlertState(null);
        setShowAlertEditor(false);
        setFeedback("Price alert removed.");
      }
    } catch {
      setFeedback("Network error while removing alert.");
    } finally {
      setSavingAlert(false);
    }
  }

  return (
    <div className="space-y-3 rounded-2xl border border-line bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={savingBookmark}
            onClick={() => void handleToggleSave()}
            className={`inline-flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-semibold transition ${
              saved
                ? "bg-brand text-white hover:bg-ink"
                : "border border-line bg-white text-ink hover:bg-soft"
            }`}
          >
            <Bookmark className={`h-4 w-4 ${saved ? "fill-current" : ""}`} />
            <span>{saved ? "Saved" : "Save Listing"}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAlertEditor((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-semibold transition ${
              alertState
                ? "bg-brand text-white hover:bg-ink"
                : "border border-line bg-white text-ink hover:bg-soft"
            }`}
          >
            {alertState ? (
              <BellRing className="h-4 w-4" />
            ) : (
              <Bell className="h-4 w-4" />
            )}
            <span>
              {alertState
                ? `Alert: ≤ ${formatINR(alertState.targetPrice)}`
                : "Set Price Alert"}
            </span>
          </button>
        </div>

        {!initialPrefs.isSignedIn && dataSource === "supabase" && (
          <Link
            href={`/auth/login?next=${encodeURIComponent(`/listings/${listingSlug}`)}`}
            className="text-xs font-semibold text-ink hover:underline"
          >
            Sign in to save &amp; track →
          </Link>
        )}
      </div>

      {showAlertEditor && (
        <form
          onSubmit={(e) => void handleSaveAlert(e)}
          className="flex flex-wrap items-end gap-2 border-t border-line pt-3"
        >
          <label className="space-y-1">
            <span className="block text-[11px] font-semibold text-ink-soft">
              Notify me when total price drops to (₹/{unitLabel})
            </span>
            <input
              type="number"
              min={50}
              step={10}
              value={targetInput}
              onChange={(e) => setTargetInput(e.target.value)}
              className="w-40 rounded-2xl border border-line px-3 py-1.5 text-sm text-ink focus:border-brand focus:outline-none"
            />
          </label>

          <button
            type="submit"
            disabled={savingAlert}
            className="inline-flex items-center gap-1 rounded-2xl bg-brand px-3.5 py-2 text-xs font-semibold text-white hover:bg-ink disabled:opacity-50"
          >
            <Check className="h-3.5 w-3.5" />
            <span>{alertState ? "Update Alert" : "Watch Price"}</span>
          </button>

          {alertState && (
            <button
              type="button"
              disabled={savingAlert}
              onClick={() => void handleDeleteAlert()}
              className="inline-flex items-center gap-1 rounded-2xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete</span>
            </button>
          )}
        </form>
      )}

      {feedback && (
        <p className="text-xs font-medium text-ink-soft" role="status">
          {feedback}
        </p>
      )}
    </div>
  );
}
