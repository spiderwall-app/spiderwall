import type { RuleGroup } from "@/common/interfaces/rule-group";
import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import toast from "react-hot-toast";
import { useQuery } from "react-query";

export default function useruleGroup(ruleGroupId: string) {
  const { data, isLoading, error } = useQuery<RuleGroup, Error>(
    ["ruleGroup", ruleGroupId],
    async () => {
      try {
        const res = await request(
          "GET",
          endpoint(`api/v1/rule/group/${ruleGroupId}`),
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
      enabled: !!ruleGroupId,
    },
  );

  return { ruleGroup: data, isLoading, error };
}
