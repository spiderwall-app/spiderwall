import { useMemo } from "react";
import { useQueries } from "react-query";

import { request } from "@/common/utils/request";
import { buildUrl } from "@/common/utils/helpers";
import { endpoint as requestEndPoin } from "@/common/utils/helpers";
export type Period = "1h" | "24h" | "7d" | "30d" | "90d";

const ENDPOINTS = {
  overview: "api/v1/analytics/overview/",
  topUrls: "api/v1/analytics/top-urls/",
  urlDetails: "api/v1/analytics/url-details/",
  countries: "api/v1/analytics/countries/",
  attackTypes: "api/v1/analytics/attack-types/",
  statusCodes: "api/v1/analytics/status-codes/",
  requestMethods: "api/v1/analytics/request-methods/",
  responseTime: "api/v1/analytics/response-time/",
  bandwidth: "api/v1/analytics/bandwidth/",
  trafficTimeline: "api/v1/analytics/traffic-timeline/",
  topAttackers: "api/v1/analytics/top-attackers/",
  challenges: "api/v1/analytics/challenges/",
  incidents: "api/v1/analytics/incidents/",
  ipReputation: "api/v1/analytics/ip-reputation/",
};

function analyticsRequest(
  endpoint: string,
  domainId: number | string,
  period: Period,
) {
  return request(
    "GET",
    requestEndPoin(
      buildUrl(endpoint, domainId, {
        period,
      }),
    ),
    undefined,
    {
      withCredentials: true,
      withXSRFToken: true,
    },
  );
}

export function useAnalytics(
  domainId: number | string | undefined,
  period: Period,
) {
  const queryDefinitions = useMemo(() => {
    if (!domainId) {
      return [];
    }

    return Object.entries(ENDPOINTS).map(([key, endpoint]) => ({
      queryKey: ["analytics", key, domainId, period],

      queryFn: async () => {
        const response = await analyticsRequest(endpoint, domainId, period);

        return response.data;
      },

      // React Query v3 options
      staleTime: 60 * 1000,

      cacheTime: 5 * 60 * 1000,

      refetchOnWindowFocus: false,

      enabled: true,
    }));
  }, [domainId, period]);

  const queries = useQueries(queryDefinitions);

  return {
    // ================================
    // DATA
    // ================================

    overview: queries[0]?.data,

    topUrls: queries[1]?.data,

    urlDetails: queries[2]?.data,

    countries: queries[3]?.data,

    attackTypes: queries[4]?.data,

    statusCodes: queries[5]?.data,

    requestMethods: queries[6]?.data,

    responseTime: queries[7]?.data,

    bandwidth: queries[8]?.data,

    trafficTimeline: queries[9]?.data,

    topAttackers: queries[10]?.data,

    challenges: queries[11]?.data,

    incidents: queries[12]?.data,

    ipReputation: queries[13]?.data,

    // ================================
    // STATES
    // ================================

    isLoading: queries.some((query) => query.isLoading),

    isFetching: queries.some((query) => query.isFetching),

    hasError: queries.some((query) => query.isError),

    queries,
  };
}
