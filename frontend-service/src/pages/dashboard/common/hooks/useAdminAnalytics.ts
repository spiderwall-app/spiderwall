import { useQuery } from "react-query";

import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";

import type { AdminAnalytics } from "@/common/interfaces/adminAnalytics";

export default function useAdminAnalytics(period: string = "24h") {
  const { data, isLoading, error, refetch } = useQuery<AdminAnalytics, Error>(
    ["admin-analytics", period],

    async () => {
      const response = await request(
        "GET",
        endpoint(`api/v1/analytics/admin/?period=${period}`),
        null,
        {
          withCredentials: true,
          withXSRFToken: true,
        },
      );

      return response.data.data;
    },

    {
      keepPreviousData: true,

      refetchInterval: 30000,
    },
  );

  return {
    data,
    isLoading,
    error,
    refetch,
  };
}
