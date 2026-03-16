"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  ApiError,
  getHealth,
  getIncidents,
  getLogs,
  getProcessMetrics,
  getOverview,
  getTrends,
  resolveIncident,
} from "@/lib/api";
import { clearToken, getToken } from "@/lib/auth";
import type {
  HealthStatus,
  Incident,
  LogEntry,
  OverviewStats,
  ProcessMetrics,
  TrendPoint,
} from "@/lib/types";
import { KpiCard } from "@/components/kpi-card";
import { LevelPill } from "@/components/level-pill";
import { Panel } from "@/components/panel";
import { SeverityPill } from "@/components/severity-pill";
import { StatusDot } from "@/components/status-dot";

function formatUptime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return `${h}h ${m}m`;
}

function formatPct(n: number): string {
  if (!Number.isFinite(n)) return "0.00%";
  return `${(n * 100).toFixed(2)}%`;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function formatBytes(bytes: number | null): string {
  if (bytes === null || !Number.isFinite(bytes)) return "--";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let v = bytes;
  let idx = 0;
  while (v >= 1024 && idx < units.length - 1) {
    v /= 1024;
    idx += 1;
  }
  const digits = idx === 0 ? 0 : 1;
  return `${v.toFixed(digits)} ${units[idx]}`;
}

function severityKey(severity: string): "critical" | "warning" | "info" {
  const s = (severity || "").toLowerCase();
  if (s === "critical") return "critical";
  if (s === "warning") return "warning";
  return "info";
}

function hourLabel(d: Date): string {
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function bucketIncidentsByHour(incidents: Incident[], hours: number) {
  const now = new Date();
  const end = new Date(now);
  end.setMinutes(0, 0, 0);
  const start = new Date(end);
  start.setHours(start.getHours() - (hours - 1));

  const points = Array.from({ length: hours }, (_, idx) => {
    const ts = new Date(start);
    ts.setHours(start.getHours() + idx);
    return {
      ts: ts.toISOString(),
      label: hourLabel(ts),
      critical: 0,
      warning: 0,
      info: 0,
    };
  });

  for (const incident of incidents) {
    const created = new Date(incident.created_at);
    const diff = created.getTime() - start.getTime();
    if (diff < 0) continue;
    const index = Math.floor(diff / (60 * 60 * 1000));
    if (index < 0 || index >= hours) continue;
    const k = severityKey(incident.severity);
    points[index][k] += 1;
  }

  return points;
}

const ICONS = {
  pulse: (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
      <path
        d="M3 12h4l2-6 4 12 2-6h6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  logs: (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
      <path
        d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  ),
  shield: (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
      <path
        d="M12 2l8 4v6c0 5-3.4 9.4-8 10-4.6-.6-8-5-8-10V6l8-4Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M9 12l2 2 4-5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  chip: (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
      <path
        d="M9 3v2M15 3v2M9 19v2M15 19v2M3 9h2M3 15h2M19 9h2M19 15h2"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <rect x="7" y="7" width="10" height="10" rx="2" stroke="currentColor" strokeWidth="2" />
    </svg>
  ),
  bell: (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
      <path
        d="M6 8a6 6 0 0 1 12 0c0 7 3 7 3 7H3s3 0 3-7Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M9.5 19a2.5 2.5 0 0 0 5 0"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  ),
  refresh: (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
      <path
        d="M20 12a8 8 0 1 1-2.34-5.66"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M20 4v6h-6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
};

export default function DashboardPage() {
  const router = useRouter();
  const [overview, setOverview] = useState<OverviewStats | null>(null);
  const [trends, setTrends] = useState<TrendPoint[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [processMetrics, setProcessMetrics] = useState<ProcessMetrics | null>(null);
  const [cpuPct, setCpuPct] = useState<number | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [resolving, setResolving] = useState<Record<number, boolean>>({});
  const prevCpuRef = useRef<{ cpuSeconds: number; atMs: number } | null>(null);

  const trendData = useMemo(() => {
    return trends.map((p) => ({
      ts: new Date(p.ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      error_count: p.error_count,
    }));
  }, [trends]);

  const openIncidents = useMemo(() => incidents.filter((i) => i.status === "open"), [incidents]);

  const incidentTimeline = useMemo(() => bucketIncidentsByHour(incidents, 24), [incidents]);

  const severityBreakdown = useMemo(() => {
    const counts = { critical: 0, warning: 0, info: 0 };
    for (const i of openIncidents) counts[severityKey(i.severity)] += 1;
    return [
      { name: "critical", value: counts.critical, color: "#ef4444" },
      { name: "warning", value: counts.warning, color: "#fbbf24" },
      { name: "info", value: counts.info, color: "#38bdf8" },
    ].filter((x) => x.value > 0);
  }, [openIncidents]);

  useEffect(() => {
    const token = getToken();
    if (!token) router.replace("/login");
  }, [router]);

  async function load() {
    setGlobalError(null);
    setRefreshing(true);
    try {
      const results = await Promise.allSettled([
        getHealth(),
        getOverview(),
        getTrends(24),
        getIncidents(),
        getLogs(20),
        getProcessMetrics(),
      ]);

      for (const r of results) {
        if (r.status === "rejected") {
          const e = r.reason;
          if (e instanceof ApiError && e.status === 401) {
            clearToken();
            router.replace("/login");
            return;
          }
        }
      }

      const [healthR, overviewR, trendsR, incidentsR, logsR, metricsR] = results;

      if (healthR.status === "fulfilled") setHealth(healthR.value);
      if (overviewR.status === "fulfilled") setOverview(overviewR.value);
      if (trendsR.status === "fulfilled") setTrends(trendsR.value);
      if (incidentsR.status === "fulfilled") setIncidents(incidentsR.value);
      if (logsR.status === "fulfilled") setLogs(logsR.value);
      if (metricsR.status === "fulfilled") {
        setProcessMetrics(metricsR.value);
        const cpuSeconds = metricsR.value.cpuSecondsTotal;
        if (cpuSeconds !== null) {
          const nowMs = Date.now();
          const prev = prevCpuRef.current;
          if (prev) {
            const dt = (nowMs - prev.atMs) / 1000;
            const dc = cpuSeconds - prev.cpuSeconds;
            if (dt > 0 && dc >= 0) setCpuPct((dc / dt) * 100);
          }
          prevCpuRef.current = { cpuSeconds, atMs: nowMs };
        }
      }

      const coreRejected = [overviewR, trendsR, incidentsR, logsR].some((r) => r.status === "rejected");
      if (coreRejected) setGlobalError("Some panels failed to refresh. Check API availability and authentication.");
      setLastUpdated(
        new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
      );
    } catch (err: any) {
      setGlobalError(err?.message ?? "Failed to load dashboard data");
    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => {
    load();
    const id = setInterval(load, 15_000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function signOut() {
    clearToken();
    router.replace("/login");
  }

  async function resolve(incidentId: number) {
    setResolving((m) => ({ ...m, [incidentId]: true }));
    try {
      const updated = await resolveIncident(incidentId);
      setIncidents((prev) => prev.map((i) => (i.id === incidentId ? updated : i)));
      await load();
    } catch (err: any) {
      setGlobalError(err?.message ?? "Failed to resolve incident");
    } finally {
      setResolving((m) => ({ ...m, [incidentId]: false }));
    }
  }

  const apiDocsUrl = `${process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000"}/docs`;
  const grafanaUrl = process.env.NEXT_PUBLIC_GRAFANA_URL || "http://localhost:3001";
  const prometheusUrl = process.env.NEXT_PUBLIC_PROMETHEUS_URL || "http://localhost:9090";

  const apiStatus: "ok" | "bad" | "unknown" = health
    ? health.ok
      ? "ok"
      : "bad"
    : globalError
      ? "bad"
      : "unknown";
  const dbStatus: "ok" | "bad" | "unknown" = health
    ? health.db_ok
      ? "ok"
      : "bad"
    : "unknown";

  return (
    <main className="mx-auto max-w-6xl px-6 py-10 animate-rise">
      <header className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-ink-100">
              <StatusDot status={apiStatus} />
              Live monitoring
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-ink-900/30 px-3 py-1 text-xs text-ink-200">
              <span className="text-ink-100">API</span> {apiStatus === "ok" ? "healthy" : apiStatus}
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-ink-900/30 px-3 py-1 text-xs text-ink-200">
              <span className="text-ink-100">DB</span> {dbStatus === "ok" ? "connected" : dbStatus}
            </div>
          </div>

          <h1 className="mt-4 text-3xl font-semibold tracking-tight">DevGuard AI</h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-200">
            DevOps dashboard for logs, incidents, and system health. Auto-refresh every 15 seconds.
          </p>
          <p className="mt-2 text-xs text-ink-300">
            Last updated: <span className="text-ink-100">{lastUpdated || "--"}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-ink-100 hover:bg-white/10 disabled:opacity-60"
            onClick={load}
            disabled={refreshing}
            title="Refresh"
          >
            {ICONS.refresh}
            Refresh
          </button>
          <a
            className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-ink-100 hover:bg-white/10"
            href={apiDocsUrl}
            target="_blank"
            rel="noreferrer"
          >
            API Docs
          </a>
          <a
            className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-ink-100 hover:bg-white/10"
            href={grafanaUrl}
            target="_blank"
            rel="noreferrer"
          >
            Grafana
          </a>
          <a
            className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-ink-100 hover:bg-white/10"
            href={prometheusUrl}
            target="_blank"
            rel="noreferrer"
          >
            Prometheus
          </a>
          <button className="rounded-xl bg-white/10 px-3 py-2 text-sm text-ink-50 hover:bg-white/15" onClick={signOut}>
            Sign out
          </button>
        </div>
      </header>

      {globalError ? (
        <div className="mt-8 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-100">
          {globalError}
        </div>
      ) : null}

      <section className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        <KpiCard label="Uptime" value={overview ? formatUptime(overview.uptime_seconds) : "--"} hint="API process" icon={ICONS.pulse} />
        <KpiCard
          label="Active services"
          value={overview ? overview.active_services_24h.toLocaleString() : "--"}
          hint="Unique in 24h"
          icon={ICONS.chip}
          accent="ink"
        />
        <KpiCard label="Logs (24h)" value={overview ? overview.logs_24h.toLocaleString() : "--"} hint="Ingested" icon={ICONS.logs} />
        <KpiCard
          label="Errors (24h)"
          value={overview ? overview.error_logs_24h.toLocaleString() : "--"}
          hint="ERROR/CRITICAL"
          icon={ICONS.shield}
          accent="ink"
        />
        <KpiCard label="Error rate" value={overview ? formatPct(overview.error_rate_24h) : "--"} hint="Errors / total" icon={ICONS.pulse} />
        <KpiCard
          label="Open incidents"
          value={overview ? overview.open_incidents.toLocaleString() : "--"}
          hint="Needs triage"
          icon={ICONS.bell}
          accent="ink"
        />
      </section>

      <section className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <Panel
            title="Error trend"
            subtitle="ERROR/CRITICAL logs per hour (last 24h)"
            actions={<span className="text-xs text-ink-300">source: <span className="text-ink-100">/api/v1/dashboard/error-trends</span></span>}
          >
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ left: 4, right: 12, top: 10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="errorsFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3FE6B1" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#3FE6B1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="ts"
                    tick={{ fill: "rgba(233,235,245,0.65)", fontSize: 12 }}
                    axisLine={{ stroke: "rgba(255,255,255,0.10)" }}
                    tickLine={{ stroke: "rgba(255,255,255,0.10)" }}
                    minTickGap={18}
                  />
                  <YAxis
                    tick={{ fill: "rgba(233,235,245,0.65)", fontSize: 12 }}
                    axisLine={{ stroke: "rgba(255,255,255,0.10)" }}
                    tickLine={{ stroke: "rgba(255,255,255,0.10)" }}
                    allowDecimals={false}
                    width={36}
                  />
                  <Tooltip
                    contentStyle={{
                      background: "rgba(16,20,42,0.95)",
                      border: "1px solid rgba(255,255,255,0.12)",
                      borderRadius: 12,
                      color: "rgba(245,246,250,0.95)",
                    }}
                  />
                  <Area type="monotone" dataKey="error_count" stroke="#3FE6B1" strokeWidth={2} fill="url(#errorsFill)" dot={false} isAnimationActive={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-4 rounded-xl border border-white/10 bg-ink-900/30 p-4">
              <div className="text-xs text-ink-300">Signal</div>
              <div className="mt-2 flex items-center justify-between gap-4">
                <div className="text-sm text-ink-100">
                  Error rate (24h)
                  <span className="ml-2 text-xs text-ink-300">
                    {overview ? formatPct(overview.error_rate_24h) : "--"}
                  </span>
                </div>
                <div className="w-48">
                  <div className="h-2 rounded-full bg-white/10">
                    <div
                      className="h-2 rounded-full bg-acid-500"
                      style={{ width: `${overview ? clamp(overview.error_rate_24h * 100, 0, 100) : 0}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </Panel>

          <Panel title="Incident timeline" subtitle="Incidents created per hour (stacked by severity)">
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={incidentTimeline} margin={{ left: 4, right: 12, top: 10, bottom: 0 }}>
                  <XAxis
                    dataKey="label"
                    tick={{ fill: "rgba(233,235,245,0.65)", fontSize: 12 }}
                    axisLine={{ stroke: "rgba(255,255,255,0.10)" }}
                    tickLine={{ stroke: "rgba(255,255,255,0.10)" }}
                    minTickGap={18}
                  />
                  <YAxis
                    tick={{ fill: "rgba(233,235,245,0.65)", fontSize: 12 }}
                    axisLine={{ stroke: "rgba(255,255,255,0.10)" }}
                    tickLine={{ stroke: "rgba(255,255,255,0.10)" }}
                    allowDecimals={false}
                    width={36}
                  />
                  <Tooltip
                    contentStyle={{
                      background: "rgba(16,20,42,0.95)",
                      border: "1px solid rgba(255,255,255,0.12)",
                      borderRadius: 12,
                      color: "rgba(245,246,250,0.95)",
                    }}
                  />
                  <Legend wrapperStyle={{ color: "rgba(233,235,245,0.7)" }} iconType="circle" />
                  <Bar dataKey="critical" stackId="a" fill="#ef4444" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="warning" stackId="a" fill="#fbbf24" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="info" stackId="a" fill="#38bdf8" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>

          <Panel title="Recent logs" subtitle="Latest 20 ingested logs">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="text-xs text-ink-300">
                  <tr className="border-b border-white/10">
                    <th className="py-2 pr-3">When</th>
                    <th className="py-2 pr-3">Service</th>
                    <th className="py-2 pr-3">Level</th>
                    <th className="py-2 pr-3">Message</th>
                  </tr>
                </thead>
                <tbody className="text-ink-100">
                  {logs.map((l) => (
                    <tr key={l.id} className="border-b border-white/5">
                      <td className="py-3 pr-3 text-xs text-ink-300">{new Date(l.timestamp).toLocaleString()}</td>
                      <td className="py-3 pr-3">
                        <span className="rounded-full border border-white/10 bg-white/5 px-2 py-1 text-xs text-ink-100">{l.service_name}</span>
                      </td>
                      <td className="py-3 pr-3">
                        <LevelPill level={l.level} />
                      </td>
                      <td className="py-3 pr-3">
                        <div className="max-w-[540px] truncate text-ink-50">{l.message}</div>
                      </td>
                    </tr>
                  ))}
                  {logs.length === 0 ? (
                    <tr>
                      <td className="py-4 text-sm text-ink-200" colSpan={4}>
                        No logs available. Ingest logs via <span className="text-ink-50">POST /api/v1/logs/ingest</span>.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <Panel title="System health" subtitle="Connectivity and dashboard signals">
            <div className="grid grid-cols-1 gap-3">
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-ink-900/30 px-4 py-3">
                <div className="flex items-center gap-3">
                  <StatusDot status={apiStatus} />
                  <div>
                    <div className="text-sm text-ink-50">API</div>
                    <div className="text-xs text-ink-300">/api/v1/healthz</div>
                  </div>
                </div>
                <div className="text-xs text-ink-200">{apiStatus === "ok" ? "healthy" : apiStatus}</div>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-ink-900/30 px-4 py-3">
                <div className="flex items-center gap-3">
                  <StatusDot status={dbStatus} />
                  <div>
                    <div className="text-sm text-ink-50">Database</div>
                    <div className="text-xs text-ink-300">PostgreSQL connectivity</div>
                  </div>
                </div>
                <div className="text-xs text-ink-200">{dbStatus === "ok" ? "connected" : dbStatus}</div>
              </div>

              <div className="rounded-xl border border-white/10 bg-ink-900/30 px-4 py-3">
                <div className="text-sm text-ink-50">Auth</div>
                <div className="mt-1 text-xs text-ink-300">JWT required for logs and incidents endpoints.</div>
              </div>

              <div className="rounded-xl border border-white/10 bg-ink-900/30 px-4 py-3">
                <div className="text-sm text-ink-50">Process metrics</div>
                <div className="mt-2 grid grid-cols-2 gap-3">
                  <div className="rounded-lg border border-white/10 bg-white/5 p-3">
                    <div className="text-[11px] text-ink-300">CPU (approx)</div>
                    <div className="mt-1 text-sm font-medium text-ink-50">
                      {cpuPct === null ? "--" : `${cpuPct.toFixed(1)}%`}
                    </div>
                    <div className="mt-2 h-2 rounded-full bg-white/10">
                      <div
                        className="h-2 rounded-full bg-acid-500"
                        style={{ width: `${cpuPct === null ? 0 : clamp(cpuPct, 0, 200) / 2}%` }}
                      />
                    </div>
                    <div className="mt-1 text-[11px] text-ink-300">Derived from /metrics</div>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-white/5 p-3">
                    <div className="text-[11px] text-ink-300">RAM (RSS)</div>
                    <div className="mt-1 text-sm font-medium text-ink-50">
                      {formatBytes(processMetrics?.residentMemoryBytes ?? null)}
                    </div>
                    <div className="mt-1 text-[11px] text-ink-300">process_resident_memory_bytes</div>
                  </div>
                </div>
              </div>
            </div>
          </Panel>

          <Panel
            title="Alerts queue"
            subtitle="Open incidents (actionable)"
            actions={<span className="rounded-full border border-white/10 bg-white/5 px-2 py-1 text-xs text-ink-200">{openIncidents.length} open</span>}
          >
            <div className="space-y-3">
              {openIncidents.slice(0, 8).map((i) => (
                <div key={i.id} className="rounded-xl border border-white/10 bg-ink-900/30 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-ink-50">{i.title}</div>
                      <div className="mt-2 line-clamp-2 text-xs text-ink-200">{i.description}</div>
                      {i.ai_analysis ? (
                        <div className="mt-2 line-clamp-2 text-xs text-ink-300">AI: {i.ai_analysis}</div>
                      ) : null}
                      <div className="mt-2 text-[11px] text-ink-300">{new Date(i.created_at).toLocaleString()}</div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <SeverityPill severity={i.severity} />
                      <button
                        className="rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-xs text-ink-100 hover:bg-white/10 disabled:opacity-60"
                        onClick={() => resolve(i.id)}
                        disabled={!!resolving[i.id]}
                        title="Mark as resolved"
                      >
                        {resolving[i.id] ? "Resolving..." : "Resolve"}
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              {openIncidents.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-ink-900/30 p-4 text-sm text-ink-200">
                  No open incidents. Ingest an <span className="text-ink-50">ERROR</span> log to trigger detection.
                </div>
              ) : null}
            </div>
          </Panel>

          <Panel title="Alert mix" subtitle="Open incidents by severity">
            <div className="grid grid-cols-2 gap-4">
              <div className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={
                        severityBreakdown.length
                          ? severityBreakdown
                          : [{ name: "none", value: 1, color: "#2b3358" }]
                      }
                      dataKey="value"
                      nameKey="name"
                      innerRadius={44}
                      outerRadius={70}
                      paddingAngle={2}
                      stroke="rgba(255,255,255,0.10)"
                    >
                      {(severityBreakdown.length
                        ? severityBreakdown
                        : [{ name: "none", value: 1, color: "#2b3358" }]
                      ).map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: "rgba(16,20,42,0.95)",
                        border: "1px solid rgba(255,255,255,0.12)",
                        borderRadius: 12,
                        color: "rgba(245,246,250,0.95)",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2">
                {severityBreakdown.length ? (
                  severityBreakdown.map((s) => (
                    <div key={s.name} className="flex items-center justify-between rounded-xl border border-white/10 bg-ink-900/30 px-3 py-2">
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
                        <span className="text-xs font-medium text-ink-100">{s.name}</span>
                      </div>
                      <span className="text-xs text-ink-200">{s.value}</span>
                    </div>
                  ))
                ) : (
                  <div className="rounded-xl border border-white/10 bg-ink-900/30 px-3 py-2 text-sm text-ink-200">
                    No open alerts.
                  </div>
                )}
              </div>
            </div>
          </Panel>
        </div>
      </section>
    </main>
  );
}
