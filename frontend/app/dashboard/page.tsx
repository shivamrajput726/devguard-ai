"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { getIncidents, getOverview, getTrends } from "@/lib/api";
import { clearToken, getToken } from "@/lib/auth";
import type { Incident, OverviewStats, TrendPoint } from "@/lib/types";
import { StatCard } from "@/components/stat-card";
import { SeverityPill } from "@/components/severity-pill";

function formatUptime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return `${h}h ${m}m`;
}

export default function DashboardPage() {
  const router = useRouter();
  const [overview, setOverview] = useState<OverviewStats | null>(null);
  const [trends, setTrends] = useState<TrendPoint[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [error, setError] = useState<string | null>(null);

  const trendData = useMemo(() => {
    return trends.map((p) => ({
      ts: new Date(p.ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      error_count: p.error_count,
    }));
  }, [trends]);

  useEffect(() => {
    const token = getToken();
    if (!token) router.replace("/login");
  }, [router]);

  useEffect(() => {
    let mounted = true;
    async function load() {
      setError(null);
      try {
        const [o, t, i] = await Promise.all([
          getOverview(),
          getTrends(24),
          getIncidents(),
        ]);
        if (!mounted) return;
        setOverview(o);
        setTrends(t);
        setIncidents(i);
      } catch (err: any) {
        if (!mounted) return;
        setError(err?.message ?? "Failed to load dashboard data");
      }
    }
    load();
    const id = setInterval(load, 15_000);
    return () => {
      mounted = false;
      clearInterval(id);
    };
  }, []);

  function signOut() {
    clearToken();
    router.replace("/login");
  }

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-ink-100">
            <span className="h-2 w-2 rounded-full bg-acid-500 shadow-[0_0_0_4px_rgba(63,230,177,0.15)]" />
            Live monitoring
          </div>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight">DevGuard AI</h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-200">
            AI-assisted log analysis and incident detection. Refreshes every 15 seconds.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <a
            className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-ink-100 hover:bg-white/10"
            href={`${process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000"}/docs`}
            target="_blank"
            rel="noreferrer"
          >
            API Docs
          </a>
          <button
            className="rounded-xl bg-white/10 px-3 py-2 text-sm text-ink-50 hover:bg-white/15"
            onClick={signOut}
          >
            Sign out
          </button>
        </div>
      </header>

      {error ? (
        <div className="mt-8 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-100">
          {error}
        </div>
      ) : null}

      <section className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
        <StatCard
          label="Uptime"
          value={overview ? formatUptime(overview.uptime_seconds) : "—"}
          hint="API process uptime"
        />
        <StatCard
          label="Logs (24h)"
          value={overview ? overview.logs_24h.toLocaleString() : "—"}
          hint="All ingested logs"
        />
        <StatCard
          label="Errors (24h)"
          value={overview ? overview.error_logs_24h.toLocaleString() : "—"}
          hint="ERROR/CRITICAL"
        />
        <StatCard
          label="Error rate"
          value={overview ? `${(overview.error_rate_24h * 100).toFixed(2)}%` : "—"}
          hint="Errors / total"
        />
        <StatCard
          label="Open incidents"
          value={overview ? overview.open_incidents.toLocaleString() : "—"}
          hint="Needs triage"
        />
      </section>

      <section className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-white/5 p-6 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-ink-100">Error trends (last 24h)</h2>
            <span className="text-xs text-ink-300">auto</span>
          </div>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <XAxis
                  dataKey="ts"
                  tick={{ fill: "rgba(233,235,245,0.7)", fontSize: 12 }}
                  axisLine={{ stroke: "rgba(255,255,255,0.1)" }}
                  tickLine={{ stroke: "rgba(255,255,255,0.1)" }}
                />
                <YAxis
                  tick={{ fill: "rgba(233,235,245,0.7)", fontSize: 12 }}
                  axisLine={{ stroke: "rgba(255,255,255,0.1)" }}
                  tickLine={{ stroke: "rgba(255,255,255,0.1)" }}
                />
                <Tooltip
                  contentStyle={{
                    background: "rgba(16,20,42,0.95)",
                    border: "1px solid rgba(255,255,255,0.12)",
                    borderRadius: 12,
                    color: "rgba(245,246,250,0.95)",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="error_count"
                  stroke="#3FE6B1"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-3 text-xs text-ink-300">
            Trend data comes from <span className="text-ink-100">/api/v1/dashboard/error-trends</span>.
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
          <h2 className="text-sm font-medium text-ink-100">Active alerts</h2>
          <p className="mt-1 text-xs text-ink-300">Latest open incidents</p>

          <div className="mt-4 space-y-3">
            {incidents.filter((i) => i.status === "open").slice(0, 6).map((i) => (
              <div key={i.id} className="rounded-xl border border-white/10 bg-ink-900/30 p-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="truncate text-sm text-ink-50">{i.title}</div>
                  <SeverityPill severity={i.severity} />
                </div>
                <div className="mt-2 line-clamp-2 text-xs text-ink-200">{i.description}</div>
                <div className="mt-2 text-[11px] text-ink-300">
                  {new Date(i.created_at).toLocaleString()}
                </div>
              </div>
            ))}

            {incidents.length === 0 ? (
              <div className="rounded-xl border border-white/10 bg-ink-900/30 p-3 text-sm text-ink-200">
                No incidents yet. Ingest an <span className="text-ink-50">ERROR</span> log to trigger detection.
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <section className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-medium text-ink-100">Incidents</h2>
          <span className="text-xs text-ink-300">{incidents.length} total</span>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="text-xs text-ink-300">
              <tr className="border-b border-white/10">
                <th className="py-2 pr-3">When</th>
                <th className="py-2 pr-3">Title</th>
                <th className="py-2 pr-3">Severity</th>
                <th className="py-2 pr-3">Status</th>
              </tr>
            </thead>
            <tbody className="text-ink-100">
              {incidents.slice(0, 50).map((i) => (
                <tr key={i.id} className="border-b border-white/5">
                  <td className="py-3 pr-3 text-xs text-ink-300">
                    {new Date(i.created_at).toLocaleString()}
                  </td>
                  <td className="py-3 pr-3">
                    <div className="max-w-[520px] truncate text-ink-50">{i.title}</div>
                    {i.ai_analysis ? (
                      <div className="mt-1 line-clamp-2 text-xs text-ink-300">{i.ai_analysis}</div>
                    ) : null}
                  </td>
                  <td className="py-3 pr-3">
                    <SeverityPill severity={i.severity} />
                  </td>
                  <td className="py-3 pr-3">
                    <span className="rounded-full border border-white/10 bg-white/5 px-2 py-1 text-xs text-ink-100">
                      {i.status}
                    </span>
                  </td>
                </tr>
              ))}
              {incidents.length === 0 ? (
                <tr>
                  <td className="py-4 text-sm text-ink-200" colSpan={4}>
                    No incidents available.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}

