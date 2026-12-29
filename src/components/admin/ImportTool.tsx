"use client";

import { useState, type FormEvent } from "react";
import { btnGhost, btnPrimary, cardCls, inputCls, labelCls, postJson } from "@/components/admin/ui";

interface Summary {
  rowsSeen?: number;
  listingsCreated?: number;
  listingsMatched?: number;
  pricesWritten?: number;
  dryRun?: boolean;
  skipped?: { index: number; reason: string }[];
  details?: string[];
  error?: string;
}

const TEMPLATE = `title,category,area,url,external_id,base_price,taxes_and_fees,deposit,free_cancellation,cancellation_policy,rating,reviews,description
Honda Activa 6G,bikes-scooters,Rajarampuri,https://example.com/book/activa,ACT-1,399,20,1000,true,Free cancellation up to 12 hrs before pickup,,,Automatic scooter with helmet
`;

/** Upload a CSV of vendor prices. Always preview (dry run) first. */
export function ImportTool({ cities }: { cities: { slug: string; name: string }[] }) {
  const [source, setSource] = useState("");
  const [citySlug, setCitySlug] = useState(cities.find((c) => c.slug === "kolhapur")?.slug ?? cities[0]?.slug ?? "");
  const [csv, setCsv] = useState("");
  const [fileName, setFileName] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Summary | null>(null);

  async function run(dryRun: boolean) {
    setBusy(true);
    setResult(null);
    const res = await postJson<Summary>("/api/admin/ingest", { source, citySlug, csv, dryRun });
    setBusy(false);
    setResult(res.data);
  }

  function downloadTemplate() {
    const url = URL.createObjectURL(new Blob([TEMPLATE], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "rental-hatke-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const ready = source.trim().length >= 2 && csv.length > 0;

  return (
    <form onSubmit={(e: FormEvent) => { e.preventDefault(); void run(true); }} className={`${cardCls} space-y-4`}>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={labelCls}>
          Vendor / source name
          <input className={inputCls} value={source} onChange={(e) => setSource(e.target.value)} placeholder="e.g. kolhapur-rides" required />
        </label>
        <label className={labelCls}>
          City
          <select className={inputCls} value={citySlug} onChange={(e) => setCitySlug(e.target.value)}>
            {cities.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>
        </label>
      </div>

      <label className={labelCls}>
        CSV file
        <input
          type="file"
          accept=".csv,text/csv"
          className={inputCls}
          onChange={async (e) => {
            const f = e.target.files?.[0];
            setResult(null);
            if (!f) return;
            setFileName(f.name);
            setCsv(await f.text());
          }}
        />
      </label>
      {fileName && <p className="text-xs text-neutral-500">{fileName} loaded ({csv.split("\n").length - 1} lines)</p>}

      <div className="flex flex-wrap gap-2">
        <button className={btnPrimary} disabled={!ready || busy}>{busy ? "Working…" : "Preview (nothing saved)"}</button>
        <button type="button" className={btnGhost} disabled={!ready || busy || !result || result.error !== undefined || result.dryRun !== true} onClick={() => void run(false)}>
          Import for real
        </button>
        <button type="button" className={btnGhost} onClick={downloadTemplate}>Download template</button>
      </div>

      {result && (
        <div className={`rounded-lg border p-4 text-sm ${result.error ? "border-rose-200 bg-rose-50 text-rose-800" : "border-neutral-200 bg-neutral-50 text-neutral-800"}`}>
          {result.error ? (
            <>
              <p className="font-semibold">{result.error}</p>
              {result.details && <ul className="mt-2 list-disc space-y-0.5 pl-5 text-xs">{result.details.map((d) => <li key={d}>{d}</li>)}</ul>}
            </>
          ) : (
            <>
              <p className="font-semibold">{result.dryRun ? "Preview only. Nothing was saved." : "Import complete."}</p>
              <p className="mt-1 text-xs">
                {result.rowsSeen} rows · {result.listingsCreated} new listings · {result.listingsMatched} matched to existing · {result.pricesWritten} prices
              </p>
              {result.skipped && result.skipped.length > 0 && (
                <ul className="mt-2 list-disc pl-5 text-xs text-rose-700">
                  {result.skipped.slice(0, 10).map((s) => <li key={s.index}>Row {s.index + 2}: {s.reason}</li>)}
                </ul>
              )}
            </>
          )}
        </div>
      )}
    </form>
  );
}
