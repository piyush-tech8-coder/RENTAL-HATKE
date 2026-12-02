export interface PolicyBadgeProps {
  label: string;
  value: string | number | boolean;
  tone?: "default" | "success" | "warning";
}

/**
 * Compact badge summarizing a key rental policy or listing attribute.
 */
export default function PolicyBadge({
  label,
  value,
  tone = "default",
}: PolicyBadgeProps) {
  const display = typeof value === "boolean" ? (value ? "Yes" : "No") : value;

  const toneClasses =
    tone === "success"
      ? "border-line bg-soft text-emerald-700"
      : tone === "warning"
        ? "border-line bg-soft text-ink"
        : "border-line bg-soft text-ink";

  return (
    <div
      className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium ${toneClasses}`}
    >
      <span className="font-semibold">{label}:</span>
      <span>{display}</span>
    </div>
  );
}
