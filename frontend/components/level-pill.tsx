function pill(level: string): { label: string; className: string } {
  const s = level.toUpperCase();
  if (s === "CRITICAL")
    return { label: "CRITICAL", className: "border-red-500/40 bg-red-500/15 text-red-100" };
  if (s === "ERROR")
    return { label: "ERROR", className: "border-rose-500/40 bg-rose-500/15 text-rose-100" };
  if (s === "WARN" || s === "WARNING")
    return { label: "WARN", className: "border-amber-400/40 bg-amber-400/15 text-amber-100" };
  if (s === "INFO")
    return { label: "INFO", className: "border-sky-400/40 bg-sky-400/10 text-sky-100" };
  if (s === "DEBUG")
    return { label: "DEBUG", className: "border-white/15 bg-white/5 text-ink-200" };
  return { label: s || "LOG", className: "border-white/15 bg-white/5 text-ink-200" };
}

export function LevelPill({ level }: { level: string }) {
  const p = pill(level);
  return (
    <span className={`rounded-full border px-2 py-1 text-[11px] font-medium ${p.className}`}>
      {p.label}
    </span>
  );
}

