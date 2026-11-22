import type { ThreatIntelligence } from "@/common/interfaces/ThreatIntelligence";
import { useQuery } from "react-query";
import { threatIntelligenceKeys } from "./threatIntelligenceKeys";
import { request } from "@/common/utils/request";
import { endpoint } from "@/common/utils/helpers";
import toast from "react-hot-toast";

export const useThreatIntelligenceDetail = (id?: number) => {
  return useQuery<ThreatIntelligence>({
    queryKey: id
      ? threatIntelligenceKeys.detail(id)
      : ["threat-intelligence", "detail", "empty"],

    queryFn: async () => {
      try {
        const res = await request(
          "GET",
          endpoint(`api/v1/threat-intelligence/${id}/`),
          null,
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

    enabled: !!id,
  });
};
