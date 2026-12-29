"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { btnGhost, btnPrimary, cardCls, inputCls, labelCls, postJson } from "@/components/admin/ui";

export interface CityRow {
  id: string;
  name: string;
  state: string;
  isActive: boolean;
  listingCount: number;
}

const EMPTY = { id: "", name: "", state: "", isActive: true };

/** Add cities and switch them on or off. */
export function CitiesManager({ cities }: { cities: CityRow[] }) {
  const router = useRouter();
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [filter, setFilter] = useState("");

  async function save(payload: typeof EMPTY) {
    setBusy(true);
    setMsg(null);
    const res = await postJson("/api/admin/cities", { ...payload, id: payload.id || undefined });
    setBusy(false);
    if (!res.ok) return setMsg({ ok: false, text: res.data.error ?? "Could not save." });
    setMsg({ ok: true, text: payload.id ? "City updated." : "City added." });
    setForm(EMPTY);
    router.refresh();
  }

  const shown = cities.filter((c) => c.name.toLowerCase().includes(filter.toLowerCase()));

  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <form onSubmit={(e: FormEvent) => { e.preventDefault(); void save(form); }} className={`${cardCls} space-y-3`}>
        <h2 className="text-base font-semibold text-neutral-900">{form.id ? "Edit city" : "Add a city"}</h2>
        <label className={labelCls}>
          City / town
          <input className={inputCls} required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Satara" />
        </label>
        <label className={labelCls}>
          State
          <input className={inputCls} required value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} placeholder="Maharashtra" />
        </label>
        {msg && <p className={`text-xs font-medium ${msg.ok ? "text-emerald-700" : "text-rose-700"}`}>{msg.text}</p>}
        <div className="flex gap-2">
          <button className={btnPrimary} disabled={busy}>{form.id ? "Save changes" : "Add city"}</button>
          {form.id && <button type="button" className={btnGhost} onClick={() => setForm(EMPTY)}>Cancel</button>}
        </div>
      </form>

      <div className={`${cardCls} space-y-3`}>
        <input className={inputCls} value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={`Search ${cities.length} cities…`} aria-label="Search cities" />
        <ul className="max-h-[480px] divide-y divide-neutral-100 overflow-y-auto">
          {shown.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
              <div>
                <p className="font-medium text-neutral-900">{c.name}</p>
                <p className="text-xs text-neutral-500">{c.state} · {c.listingCount} listings</p>
              </div>
              <div className="flex gap-2">
                <button className={btnGhost} onClick={() => void save({ id: c.id, name: c.name, state: c.state, isActive: !c.isActive })}>
                  {c.isActive ? "Hide" : "Show"}
                </button>
                <button className={btnGhost} onClick={() => setForm({ id: c.id, name: c.name, state: c.state, isActive: c.isActive })}>Edit</button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
