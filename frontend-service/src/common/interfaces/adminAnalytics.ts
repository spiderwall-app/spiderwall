export interface AdminAnalyticsOverview {
  total_requests: number;
  clean_requests: number;
  attack_requests: number;
  blocked_requests: number;
  challenge_requests: number;
  threat_rate: number;
  bandwidth: number;
  average_response_time: number;
}

export interface AdminTrafficPoint {
  time: string;
  total: number;
  clean: number;
  attacks: number;
  blocked: number;
  challenge: number;
}

export interface AdminAttackType {
  attack_type: string;
  count: number;
}

export interface AdminAttacker {
  source_ip: string;
  attacks: number;
  blocked: number;
}

export interface AdminDomain {
  domain_id: number;
  domain__name: string;
  requests: number;
  attacks: number;
  blocked: number;
}

export interface AdminCountry {
  country: string;
  total: number;
  clean: number;
  attacks: number;
  blocked: number;
}

export interface AdminStatusCode {
  status_code: number;
  count: number;
}

export interface AdminRequestMethod {
  method: string;
  count: number;
}

export interface AdminIncidents {
  total: number;
  open: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
}

export interface AdminAnalytics {
  overview: AdminAnalyticsOverview;

  traffic: AdminTrafficPoint[];

  attack_types: AdminAttackType[];

  top_attackers: AdminAttacker[];

  top_domains: AdminDomain[];

  countries: AdminCountry[];

  status_codes: AdminStatusCode[];

  request_methods: AdminRequestMethod[];

  response_time: {
    average: number;
    minimum: number;
    maximum: number;
  };

  bandwidth: {
    total: number;
  };

  incidents: AdminIncidents;
}
