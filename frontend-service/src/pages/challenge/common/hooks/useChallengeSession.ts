import type { ChallengeSession } from "@/common/interfaces/ChallengeSession";
import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import toast from "react-hot-toast";
import { useQuery } from "react-query";

export default function useChallengeSession(challengeId: string, domainId?: string) {
  const { data, isLoading, error } = useQuery<ChallengeSession, void>(
    ["challenge", challengeId, domainId],
    async () => {
      try {
        const res = await request(
          "GET",
          endpoint(`api/v1/challenges/${challengeId}`),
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
      enabled: !!challengeId,
    },
  );

  return { challengeSession: data, isLoading, error };
}
