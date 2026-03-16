import type {
  HealthStatus,
  Incident,
  LogEntry,
  OverviewStats,
  ProcessMetrics,
  TrendPoint,
} from "@/lib/types";
import { getToken } from "@/lib/auth";

function apiBase(): string {
  return process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";
}

export class ApiError extends Error {
  status: number;
  body?: string;

  constructor(status: number, message: string, body?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getToken();
  const headers = new Headers(init?.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  headers.set("Accept", "application/json");
  if (init?.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");

  const res = await fetch(`${apiBase()}${path}`, { ...init, headers });
  if (!res.ok) {
    const text = await res.text();
    let message = text || `Request failed (${res.status})`;
    try {
      const parsed = JSON.parse(text);
      if (parsed?.detail && typeof parsed.detail === "string") message = parsed.detail;
    } catch {}
    throw new ApiError(res.status, message, text);
  }
  return (await res.json()) as T;
}

export async function login(email: string, password: string): Promise<string> {
  const body = new URLSearchParams();
  body.set("username", email);
  body.set("password", password);

  const res = await fetch(`${apiBase()}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!res.ok) {
    const text = await res.text();
    let message = text || `Request failed (${res.status})`;
    try {
      const parsed = JSON.parse(text);
      if (parsed?.detail && typeof parsed.detail === "string") message = parsed.detail;
    } catch {}
    throw new ApiError(res.status, message, text);
  }
  const data = (await res.json()) as { access_token: string };
  return data.access_token;
}

export async function getHealth(): Promise<HealthStatus> {
  return apiFetch<HealthStatus>("/api/v1/healthz");
}

export async function getOverview(): Promise<OverviewStats> {
  return apiFetch<OverviewStats>("/api/v1/dashboard/overview");
}

export async function getTrends(hours: number): Promise<TrendPoint[]> {
  return apiFetch<TrendPoint[]>(`/api/v1/dashboard/error-trends?hours=${hours}`);
}

export async function getIncidents(): Promise<Incident[]> {
  return apiFetch<Incident[]>("/api/v1/incidents");
}

export async function resolveIncident(incidentId: number): Promise<Incident> {
  return apiFetch<Incident>(`/api/v1/incidents/${incidentId}`, {
    method: "PATCH",
    body: JSON.stringify({ status: "resolved" }),
  });
}

export async function getLogs(limit: number): Promise<LogEntry[]> {
  const bounded = Math.max(1, Math.min(limit, 200));
  return apiFetch<LogEntry[]>(`/api/v1/logs?limit=${bounded}`);
}

function parseUnlabeledMetric(text: string, name: string): number | null {
  const prefix = `${name} `;
  const lines = text.split("\n");
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    if (line.startsWith(prefix)) {
      const parts = line.split(/\s+/);
      if (parts.length < 2) return null;
      const v = Number(parts[1]);
      return Number.isFinite(v) ? v : null;
    }
  }
  return null;
}

export async function getProcessMetrics(): Promise<ProcessMetrics> {
  const res = await fetch(`${apiBase()}/metrics`, {
    headers: { Accept: "text/plain" },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new ApiError(res.status, text || `Request failed (${res.status})`, text);
  }
  const text = await res.text();
  return {
    residentMemoryBytes: parseUnlabeledMetric(text, "process_resident_memory_bytes"),
    cpuSecondsTotal: parseUnlabeledMetric(text, "process_cpu_seconds_total"),
  };
}
