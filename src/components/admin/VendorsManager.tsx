"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { btnGhost, btnPrimary, cardCls, inputCls, labelCls, postJson } from "@/components/admin/ui";

export interface VendorRow {
  id: string;
  name: string;
  websiteUrl: string;
  whatsapp: string;
  notes: string;
  isActive: boolean;
  listingCount: number;
}

const EMPTY = { id: "", name: "", websiteUrl: "", whatsapp: "", notes: "", isActive: true };

/** Add and edit local vendors (rental shops, stays, gear providers). */
export function VendorsManager({ vendors }: { vendors: VendorRow[] }) {
  const router = useRouter();
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const res = await postJson("/api/admin/vendors", { ...form, id: form.id || undefined });
    setBusy(false);
    if (!res.ok) return setMsg({ ok: false, text: res.data.error ?? "Could not save." });
    setMsg({ ok: true, text: form.id ? "Vendor updated." : "Vendor added." });
    setForm(EMPTY);
    router.refresh();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
      <form onSubmit={save} className={`${cardCls} space-y-3`}>
        <h2 className="text-base font-semibold text-neutral-900">{form.id ? "Edit vendor" : "Add a vendor"}</h2>
        <label className={labelCls}>
          Shop / vendor name
          <input className={inputCls} required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Kolhapur Rides" />
        </label>
        <label className={labelCls}>
          WhatsApp number (optional)
          <input className={inputCls} inputMode="tel" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} placeholder="98765 43210" />
        </label>
        <label className={labelCls}>
          Website (optional)
          <input className={inputCls} value={form.websiteUrl} onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })} placeholder="https://…" />
        </label>
        <label className={labelCls}>
          Internal notes (optional)
          <textarea className={inputCls} rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
        </label>
        <label className="flex items-center gap-2 text-sm text-neutral-700">
          <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
          Visible on the site
        </label>
        {msg && <p className={`text-xs font-medium ${msg.ok ? "text-emerald-700" : "text-rose-700"}`}>{msg.text}</p>}
        <div className="flex gap-2">
          <button className={btnPrimary} disabled={busy}>{busy ? "Saving…" : form.id ? "Save changes" : "Add vendor"}</button>
          {form.id && (
            <button type="button" className={btnGhost} onClick={() => { setForm(EMPTY); setMsg(null); }}>
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className={`${cardCls} overflow-x-auto p-0`}>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
            <tr>
              <th className="px-4 py-3">Vendor</th>
              <th className="px-4 py-3">WhatsApp</th>
              <th className="px-4 py-3">Listings</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {vendors.map((v) => (
              <tr key={v.id} className="border-b border-neutral-100 last:border-0">
                <td className="px-4 py-3 font-medium text-neutral-900">{v.name}</td>
                <td className="px-4 py-3 text-neutral-600">{v.whatsapp ? `+${v.whatsapp}` : "-"}</td>
                <td className="px-4 py-3 text-neutral-600">{v.listingCount}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${v.isActive ? "bg-[#c8ff3d] text-neutral-900" : "bg-neutral-100 text-neutral-500"}`}>
                    {v.isActive ? "Active" : "Hidden"}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <button className={btnGhost} onClick={() => { setForm({ id: v.id, name: v.name, websiteUrl: v.websiteUrl, whatsapp: v.whatsapp, notes: v.notes, isActive: v.isActive }); setMsg(null); }}>
                    Edit
                  </button>
                </td>
              </tr>
            ))}
            {vendors.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-neutral-500">No vendors yet. Add your first one.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
