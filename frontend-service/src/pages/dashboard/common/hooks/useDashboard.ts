import { useQuery } from "react-query";

import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";

import type {
  DashboardResponse,
  DashboardData,
} from "@/common/interfaces/dashboard";

export default function useDashboard() {
  const { data, isLoading, error, refetch } = useQuery<
    DashboardResponse,
    Error
  >(
    ["dashboard"],
    async () => {
      try {
        const response = await request(
          "GET",
          endpoint("api/v1/analytics/"),
          null,
          {
            withCredentials: true,
            withXSRFToken: true,
          },
        );

        return response.data;
      } catch (error) {
        throw error;
      }
    },
    {
      staleTime: 30 * 1000,
      refetchInterval: 60 * 1000,
      keepPreviousData: true,
    },
  );

  return {
    dashboard: data?.data as DashboardData | undefined,
    isLoading,
    error,
    refetch,
  };
}
