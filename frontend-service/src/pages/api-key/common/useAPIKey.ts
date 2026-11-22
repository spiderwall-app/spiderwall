import type { APIKey } from "@/common/interfaces/ApiKey";
import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import toast from "react-hot-toast";
import { useQuery } from "react-query";

export default function useAPIKey(apikeyId: string) {
  const { data, isLoading, error } = useQuery<APIKey, Error>(
    ["apiKey", apikeyId],
    async () => {
      try {
        const res = await request(
          "GET",
          endpoint(`api/v1/api-keys/${apikeyId}`),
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
        throw e;
      }
    },
    {
      enabled: !!apikeyId,
    },
  );

  return { apiKey: data, isLoading, error };
}
