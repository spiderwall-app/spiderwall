export interface Incident {
  id: number;

  domain: number | null;

  title: string;

  description: string | null;

  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

  status: "OPEN" | "INVESTIGATING" | "RESOLVED";

  source_ip: string;

  created_at: string;

  resolved_at: string | null;
}

export type IncidentSeverity = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export type IncidentStatus = "OPEN" | "INVESTIGATING" | "RESOLVED";
