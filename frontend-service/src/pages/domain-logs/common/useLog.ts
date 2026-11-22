import type { Log } from "@/common/interfaces/Log";
import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import toast from "react-hot-toast";
import { useQuery } from "react-query";

export default function useLog(logId: string, domainId?: string) {
  const { data, isLoading, error } = useQuery<Log, void>(
    ["log", logId, domainId],
    async () => {
      try {
        const res = await request(
          "GET",
          endpoint(`api/v1/logs/${logId}`),
          null,
          {
            withCredentials: true,
            params: { domain: domainId || undefined },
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
    {
      enabled: !!logId,
    },
  );

  return { log: data, isLoading, error };
}
