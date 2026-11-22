import type { Rule } from "@/common/interfaces/rule";
import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import type { UseFormSetError } from "react-hook-form";
import toast from "react-hot-toast";
import { useMutation, useQueryClient } from "react-query";
import { useNavigate } from "react-router-dom";

export default function useCreateRule(setError: UseFormSetError<Rule>) {
  const queryCLient = useQueryClient();
  const navigate = useNavigate();
  const { mutate, isLoading } = useMutation({
    mutationFn: async (data: Rule) => {
      try {
        const res = await request(
          "POST",
          endpoint("api/v1/rule/"),
          { ...data },
          {
            withCredentials: true,
            withXSRFToken: true,
          },
        );

        if (!res.data.success) {
          throw new Error(res.data?.message);
        }
        queryCLient.invalidateQueries(["rules"]);
        navigate("/rules");
        toast.success(res.data?.message);
      } catch (e: any) {
        if (e.status === 400) {
          console.log(e.response.data?.errors);
          if (Object.keys(e.response.data?.errors).length > 0) {
            (Object.keys(e.response.data?.errors) as (keyof Rule)[]).forEach(
              (er) => {
                setError(er, {
                  type: "manual",
                  message: e.response.data?.errors?.[er][0],
                });
              },
            );
          }
        }
        toast.error(e.response?.data?.message);
      }
    },
  });

  return { createRule: mutate, isLoading };
}
