"use client";

import Link from "next/link";
import { Check, CheckCircle2, Copy, QrCode, ShieldCheck } from "lucide-react";
import { useMemo, useState, useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};
const getClientOrigin = () => window.location.origin;
const getServerOrigin = () => "";
import { generateQrMatrix } from "@/lib/utils/qrcode";
import type { CouponStatus } from "@/types/database";

interface CouponQRCodeProps {
  couponCode: string;
  shopId: string;
  shopName: string;
  offerTitle: string;
  status: CouponStatus;
  claimedAt: string;
  redeemedAt: string | null;
  isPreview?: boolean;
}

/**
 * Renders a student's claimed coupon code alongside a crisp scannable SVG QR code,
 * copy-to-clipboard button, status badge, and quick link to the shop verification page.
 */
export function CouponQRCode({
  couponCode,
  shopId,
  shopName,
  offerTitle,
  status,
  redeemedAt,
  isPreview = false,
}: CouponQRCodeProps) {
  const [copied, setCopied] = useState(false);
  const origin = useSyncExternalStore(
    emptySubscribe,
    getClientOrigin,
    getServerOrigin
  );

  const verifyPath = `/discounts/verify?code=${encodeURIComponent(
    couponCode
  )}&shop=${encodeURIComponent(shopId)}`;

  const qrPayload = useMemo(() => {
    if (origin) {
      const candidate = `${origin}${verifyPath}`;
      if (new TextEncoder().encode(candidate).length <= 106) {
        return candidate;
      }
    }
    return couponCode;
  }, [origin, verifyPath, couponCode]);

  const matrix = useMemo(() => generateQrMatrix(qrPayload), [qrPayload]);
  const gridSize = matrix.length;
  const quietZone = 2;
  const viewBoxSize = gridSize + quietZone * 2;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(couponCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  }

  const statusBadge =
    status === "redeemed"
      ? {
          label: "Redeemed",
          className: "bg-ink text-white",
        }
      : status === "expired"
        ? {
            label: "Expired",
            className: "bg-rose-100 text-rose-800",
          }
        : {
            label: isPreview ? "Demo Pass" : "Ready to Redeem",
            className: "bg-brand text-white",
          };

  return (
    <div className="mt-4 rounded-2xl border border-line bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
          <QrCode className="h-4 w-4 text-emerald-700" />
          <span>Your Student Pass · {shopName}</span>
        </div>
        <span
          className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${statusBadge.className}`}
        >
          {statusBadge.label}
        </span>
      </div>

      <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row sm:items-start">
        {/* Scannable SVG QR Code */}
        <div className="shrink-0 rounded-2xl border border-line bg-white p-2.5">
          <svg
            viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
            className="h-32 w-32 sm:h-36 sm:w-36"
            role="img"
            aria-label={`QR code for coupon ${couponCode}`}
            shapeRendering="crispEdges"
          >
            <rect
              width={viewBoxSize}
              height={viewBoxSize}
              fill="#ffffff"
            />
            {matrix.map((row, r) =>
              row.map((dark, c) =>
                dark ? (
                  <rect
                    key={`${r}-${c}`}
                    x={c + quietZone}
                    y={r + quietZone}
                    width={1}
                    height={1}
                    fill="#0f172a"
                  />
                ) : null
              )
            )}
          </svg>
        </div>

        {/* Code & Actions */}
        <div className="flex-1 space-y-2.5 text-center sm:text-left">
          <p className="text-xs font-medium text-ink-soft">{offerTitle}</p>

          <div className="inline-flex items-center gap-2 rounded-2xl border border-dashed border-line bg-soft px-3 py-1.5">
            <code className="font-mono text-base font-semibold text-ink">
              {couponCode}
            </code>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 rounded-xl bg-white px-2 py-1 text-[11px] font-semibold text-ink ring-1 ring-line hover:bg-soft"
              aria-label="Copy coupon code"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-emerald-700" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>

          <p className="text-[11px] leading-relaxed text-ink-soft">
            Show this QR code + your college student ID at the counter. The shop
            scans it or verifies the code with their PIN.
          </p>

          {status === "redeemed" && redeemedAt && (
            <p className="inline-flex items-center gap-1 text-xs font-semibold text-ink">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
              Redeemed on {new Date(redeemedAt).toLocaleDateString("en-IN")}
            </p>
          )}

          {status === "claimed" && (
            <div className="pt-1">
              <Link
                href={verifyPath}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink hover:text-brand"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Open in Shop Partner Check →</span>
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
