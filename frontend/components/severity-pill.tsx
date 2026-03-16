function pill(severity: string): { label: string; className: string } {
  const s = severity.toLowerCase();
  if (s === "critical")
    return { label: "critical", className: "border-red-500/40 bg-red-500/15 text-red-100" };
  if (s === "warning")
    return { label: "warning", className: "border-amber-400/40 bg-amber-400/15 text-amber-100" };
  return { label: "info", className: "border-sky-400/40 bg-sky-400/10 text-sky-100" };
}

export function SeverityPill({ severity }: { severity: string }) {
  const p = pill(severity);
  return (
    <span className={`rounded-full border px-2 py-1 text-[11px] font-medium ${p.className}`}>
      {p.label}
    </span>
  );
}
