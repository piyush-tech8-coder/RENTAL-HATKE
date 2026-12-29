/** Shared class names and helpers for the admin screens. */
export const inputCls =
  "w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 outline-none transition focus:border-neutral-900 disabled:bg-neutral-50";
export const labelCls = "block space-y-1 text-xs font-semibold text-neutral-700";
export const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-neutral-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-neutral-700 active:scale-95 disabled:opacity-50";
export const btnGhost =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs font-semibold text-neutral-800 transition hover:border-neutral-900 active:scale-95 disabled:opacity-50";
export const cardCls = "rounded-lg border border-neutral-200 bg-white p-5";

export type ApiResult<T = Record<string, unknown>> = { ok: boolean; data: T & { error?: string } };

export async function postJson<T = Record<string, unknown>>(url: string, body: unknown): Promise<ApiResult<T>> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await res.json().catch(() => ({}))) as T & { error?: string };
    return { ok: res.ok, data };
  } catch {
    return { ok: false, data: { error: "Network error. Please try again." } as T & { error?: string } };
  }
}
