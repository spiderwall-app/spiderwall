import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import toast from "react-hot-toast";
import { useMutation, useQueryClient } from "react-query";

export default function useDeleteRuleGroup() {
  const queryCLient = useQueryClient();
  const { mutate, isLoading, error } = useMutation({
    mutationFn: async (ruleGroupId: string) => {
      try {
        const res = await request(
          "DELETE",
          endpoint(`api/v1/rule/group/${ruleGroupId}`),
          null,
          {
            withCredentials: true,
            withXSRFToken: true,
          },
        );

        if (res.data.success) {
          queryCLient.invalidateQueries(["ruleGroups"]);
          toast.success(res.data?.message);
          return true;
        } else {
          throw new Error(res.data?.message);
        }
      } catch (e: any) {
        toast.error(e.message);
        // throw e;
      }
    },
  });

  return { deleteRuleGroup: mutate, isLoading, error };
}
