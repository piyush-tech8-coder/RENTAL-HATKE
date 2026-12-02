"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Play,
  RefreshCw,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";
import { useState } from "react";
import type { RefreshSummary } from "@/lib/providers/registry";

export function AdminActions() {
  const router = useRouter();
  const [runningMode, setRunningMode] = useState<"dry" | "live" | null>(null);
  const [summary, setSummary] = useState<RefreshSummary | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function triggerRefresh(dryRun: boolean) {
    setErrorMsg(null);
    setRunningMode(dryRun ? "dry" : "live");

    try {
      const endpoint = dryRun
        ? "/api/admin/refresh?dryRun=1"
        : "/api/admin/refresh";
      const res = await fetch(endpoint, { method: "POST" });
      const data = (await res.json()) as RefreshSummary & { error?: string };

      if (!res.ok) {
        setErrorMsg(data.error || "Failed to run price refresh.");
        return;
      }

      setSummary(data);
      if (!dryRun) {
        router.refresh();
      }
    } catch {
      setErrorMsg("Network error while contacting /api/admin/refresh.");
    } finally {
      setRunningMode(null);
    }
  }

  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold text-ink">Quick Actions</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        <button
          type="button"
          disabled={runningMode !== null}
          onClick={() => void triggerRefresh(true)}
          className="flex flex-col items-start gap-2 rounded-2xl border border-line bg-white p-5 text-left transition hover:border-brand disabled:opacity-60"
        >
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-soft text-ink">
            <Play className="h-5 w-5" />
          </span>
          <span className="font-semibold text-ink">
            {runningMode === "dry" ? "Running Dry-Run…" : "Dry-Run Price Refresh"}
          </span>
          <span className="text-xs text-ink-soft">
            Check all configured adapters without inserting snapshots
          </span>
        </button>

        <button
          type="button"
          disabled={runningMode !== null}
          onClick={() => void triggerRefresh(false)}
          className="flex flex-col items-start gap-2 rounded-2xl border border-line bg-white p-5 text-left transition hover:border-brand disabled:opacity-60"
        >
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-soft text-emerald-700">
            <RefreshCw
              className={`h-5 w-5 ${runningMode === "live" ? "animate-spin" : ""}`}
            />
          </span>
          <span className="font-semibold text-ink">
            {runningMode === "live" ? "Refreshing Prices…" : "Run Live Price Refresh"}
          </span>
          <span className="text-xs text-ink-soft">
            Insert fresh price_snapshots &amp; evaluate price_alerts
          </span>
        </button>

        <Link
          href="/discounts/verify"
          className="flex flex-col items-start gap-2 rounded-2xl border border-line bg-white p-5 text-left transition hover:border-brand"
        >
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-soft text-ink-soft">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <span className="font-semibold text-ink">Shop Partner Check</span>
          <span className="text-xs text-ink-soft">
            Verify student discount codes at /discounts/verify
          </span>
        </Link>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {summary && (
        <div className="space-y-3 rounded-2xl border border-line bg-soft p-4 text-xs text-ink">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <CheckCircle2 className="h-4 w-4 text-emerald-700" />
              {summary.dryRun ? "Dry-Run Completed" : "Live Refresh Completed"} (
              {summary.mode} · {summary.durationMs}ms)
            </span>
            <span>
              Providers: <strong>{summary.providersProcessed}</strong> · Snapshots
              inserted: <strong>{summary.snapshotsInserted}</strong> · Alerts
              triggered: <strong>{summary.alertsTriggered}</strong>
            </span>
          </div>
          {summary.results.length > 0 && (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {summary.results.map((r) => (
                <div
                  key={r.providerSlug}
                  className="rounded-2xl border border-line bg-white px-3 py-2 text-ink"
                >
                  <p className="font-semibold text-ink">{r.providerName}</p>
                  <p className="text-[11px] text-ink-soft">
                    Adapter: <code>{r.adapterKey}</code> (
                    {r.adapterConfigured ? "configured" : "stub"})
                  </p>
                  <p className="mt-1 text-[11px]">
                    Checked {r.listingsChecked} · Quotes {r.quotesGenerated}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
