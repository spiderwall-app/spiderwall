import type { ThreatFilters } from "@/common/interfaces/ThreatIntelligence";

export const threatIntelligenceKeys = {
  all: ["threat-intelligence"] as const,

  lists: () => [...threatIntelligenceKeys.all, "list"] as const,

  list: (filters?: ThreatFilters) =>
    [...threatIntelligenceKeys.lists(), filters] as const,

  details: () => [...threatIntelligenceKeys.all, "detail"] as const,

  detail: (id: number) => [...threatIntelligenceKeys.details(), id] as const,
};
