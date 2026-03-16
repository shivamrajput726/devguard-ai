export type OverviewStats = {
  uptime_seconds: number;
  active_services_24h: number;
  logs_24h: number;
  error_logs_24h: number;
  open_incidents: number;
  error_rate_24h: number;
};

export type TrendPoint = {
  ts: string;
  error_count: number;
};

export type HealthStatus = {
  ok: boolean;
  db_ok: boolean;
};

export type Incident = {
  id: number;
  title: string;
  description: string;
  severity: string;
  status: string;
  ai_analysis?: string | null;
  created_at: string;
  log_entry_id?: number | null;
};

export type LogEntry = {
  id: number;
  service_name: string;
  level: string;
  message: string;
  metadata_json?: Record<string, unknown> | null;
  timestamp: string;
};

export type ProcessMetrics = {
  residentMemoryBytes: number | null;
  cpuSecondsTotal: number | null;
};
