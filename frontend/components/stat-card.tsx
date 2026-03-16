export function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
      <div className="text-xs text-ink-300">{label}</div>
      <div className="mt-2 text-2xl font-semibold tracking-tight text-ink-50">
        {value}
      </div>
      {hint ? <div className="mt-2 text-xs text-ink-300">{hint}</div> : null}
    </div>
  );
}

