import type {
  ThreatFilters,
  ThreatIntelligenceListResponse,
} from "@/common/interfaces/ThreatIntelligence";
import { useQuery } from "react-query";
import { threatIntelligenceKeys } from "./threatIntelligenceKeys";
import { request } from "@/common/utils/request";
import { endpoint } from "@/common/utils/helpers";
import toast from "react-hot-toast";

export const useThreatIntelligence = (filters?: ThreatFilters) => {
  return useQuery<ThreatIntelligenceListResponse>({
    queryKey: threatIntelligenceKeys.list(filters),

    queryFn: async () => {
      try {
        const res = await request(
          "GET",
          endpoint("api/v1/threat-intelligence/"),
          filters,
          {
            withCredentials: true,
            withXSRFToken: true,
          },
        );

        if (res.data.success) {
          return res.data?.data;
        } else {
          throw new Error(res.data?.message);
        }
      } catch (e: any) {
        toast.error(e.message);
      }
    },
  });
};
