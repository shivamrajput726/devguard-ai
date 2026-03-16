import React from "react";

export function KpiCard({
  label,
  value,
  hint,
  accent = "acid",
  icon,
}: {
  label: string;
  value: string;
  hint?: string;
  accent?: "acid" | "ink";
  icon?: React.ReactNode;
}) {
  const accentClasses =
    accent === "acid"
      ? "from-acid-500/25 to-acid-500/0"
      : "from-ink-400/25 to-ink-400/0";

  return (
    <div className="group relative overflow-hidden rounded-2xl border border-white/10 bg-white/5 p-5 shadow-glow">
      <div className={`absolute -left-14 -top-14 h-40 w-40 rounded-full bg-gradient-to-br ${accentClasses}`} />
      <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent" />

      <div className="relative flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="text-xs text-ink-300">{label}</div>
          <div className="mt-2 truncate text-2xl font-semibold tracking-tight text-ink-50">
            {value}
          </div>
          {hint ? <div className="mt-2 text-xs text-ink-300">{hint}</div> : null}
        </div>

        {icon ? (
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/10 bg-ink-900/30 text-ink-100">
            {icon}
          </div>
        ) : null}
      </div>
    </div>
  );
}

