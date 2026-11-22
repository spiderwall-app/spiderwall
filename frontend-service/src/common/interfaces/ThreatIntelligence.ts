export interface ThreatIntelligence {
  id: number;
  ip_address: string;
  source: string;
  category: string;
  risk_score: number;
  description: string | null;
  active: boolean;
  first_seen: string;
  last_updated: string;
}

export interface ThreatIntelligenceResponse {
  success: boolean;
  message: string;
  data: ThreatIntelligence;
}

export interface ThreatIntelligenceListResponse {
  success: boolean;
  message: string;
  data: ThreatIntelligence[];
}

export interface ThreatIntelligenceCheckData {
  found: boolean;
  ip_address: string;
  risk_score: number;
  category: string | null;
  source: string | null;
  active: boolean;
  description?: string | null;
  first_seen?: string;
  last_updated?: string;
}

export interface ThreatIntelligenceCheckResponse {
  success: boolean;
  message: string;
  data: ThreatIntelligenceCheckData;
}

export interface ThreatFilters {
  ip?: string;
  source?: string;
  category?: string;
  active?: boolean;
  min_risk?: number;
  max_risk?: number;
}
