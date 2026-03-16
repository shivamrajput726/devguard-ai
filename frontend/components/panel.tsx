import React from "react";

export function Panel({
  title,
  subtitle,
  actions,
  children,
  className,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={[
        "relative overflow-hidden rounded-2xl border border-white/10 bg-white/5 p-6 shadow-glow backdrop-blur",
        className || "",
      ].join(" ")}
    >
      <div className="pointer-events-none absolute inset-0 opacity-70 [background:radial-gradient(900px_circle_at_20%_-10%,rgba(63,230,177,0.12),transparent_40%),radial-gradient(700px_circle_at_90%_10%,rgba(76,90,158,0.18),transparent_45%)]" />

      <div className="relative flex items-start justify-between gap-4">
        <div>
          <h2 className="text-sm font-medium text-ink-50">{title}</h2>
          {subtitle ? <p className="mt-1 text-xs text-ink-300">{subtitle}</p> : null}
        </div>
        {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
      </div>

      <div className="relative mt-5">{children}</div>
    </section>
  );
}

