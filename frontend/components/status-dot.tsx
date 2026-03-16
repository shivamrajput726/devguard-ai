export function StatusDot({ status }: { status: "ok" | "warn" | "bad" | "unknown" }) {
  const c =
    status === "ok"
      ? "bg-acid-500"
      : status === "warn"
        ? "bg-amber-400"
        : status === "bad"
          ? "bg-red-500"
          : "bg-white/40";

  return (
    <span className="inline-flex items-center gap-2">
      <span className={`h-2.5 w-2.5 rounded-full ${c} shadow-[0_0_0_4px_rgba(255,255,255,0.06)]`} />
    </span>
  );
}

