import type { Incident, OverviewStats, TrendPoint } from "@/lib/types";
import { getToken } from "@/lib/auth";

function apiBase(): string {
  return process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";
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
    throw new Error(text || `Request failed (${res.status})`);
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
  if (!res.ok) throw new Error(await res.text());
  const data = (await res.json()) as { access_token: string };
  return data.access_token;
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

