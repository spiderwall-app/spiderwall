import type { Rule } from "@/common/interfaces/rule";
import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import toast from "react-hot-toast";
import { useQuery } from "react-query";

export default function useRule(ruleId: string) {
  const { data, isLoading, error } = useQuery<Rule, Error>(
    ["rule", ruleId],
    async () => {
      try {
        const res = await request(
          "GET",
          endpoint(`api/v1/rule/${ruleId}`),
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
      enabled: !!ruleId,
    },
  );

  return { rule: data, isLoading, error };
}
