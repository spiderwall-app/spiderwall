export interface DashboardOverview {
  domains: number;
  total_requests: number;
  blocked_requests: number;
  attack_requests: number;
  challenge_requests: number;
  incidents: number;
}

export interface SecurityHealthIncidents {
  total: number;
  open: number;
  critical: number;
  high: number;
}

export interface SecurityHealth {
  score: number;
  level: "GOOD" | "MEDIUM" | "WARNING" | "CRITICAL" | "NO_DOMAINS";
  status: "protected" | "attention_required" | "inactive";
  incidents: SecurityHealthIncidents;
}

export interface DashboardDomain {
  id: number | string;
  name: string;
  status: "protected" | "attention";
  requests: number;
  open_incidents: number;
  created_at: string;
}

export interface DashboardAlert {
  id: number | string;
  domain: string | null;
  severity: string;
  status: string;
  source_ip: string | null;
  created_at: string;
}

export interface DashboardAlerts {
  total: number;
  items: DashboardAlert[];
}

export interface DashboardActivity {
  id: number | string;
  domain: string | null;
  ip: string | null;
  type: string;
  action: string;
  created_at: string;
}

export interface DashboardTraffic {
  date: string;
  total: number;
  attacks: number;
  blocked: number;
  challenges: number;
}

export interface DashboardQuickActions {
  domains: number;
  incidents: number;
}

export interface DashboardData {
  overview: DashboardOverview;
  security_health: SecurityHealth;
  domains: DashboardDomain[];
  alerts: DashboardAlerts;
  activity: DashboardActivity[];
  traffic: DashboardTraffic[];
  quick_actions: DashboardQuickActions;
}

export interface DashboardResponse {
  success: boolean;
  message: string;
  data: DashboardData;
}
