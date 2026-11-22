import type { RateLimitViolation } from "@/common/interfaces/rate-limit-violation";
import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import type { UseFormSetError } from "react-hook-form";
import toast from "react-hot-toast";
import { useMutation, useQueryClient } from "react-query";

export default function useCreateRateLimitViolation(
  setError: UseFormSetError<RateLimitViolation>,
) {
  const queryCLient = useQueryClient();
  const { mutate, isLoading } = useMutation({
    mutationFn: async (data: RateLimitViolation) => {
      try {
        const res = await request(
          "POST",
          endpoint("api/v1/rate-limit/violation/"),
          { ...data },
          {
            withCredentials: true,
            withXSRFToken: true,
          },
        );

        if (!res.data.success) {
          throw new Error(res.data?.message);
        }
        queryCLient.invalidateQueries(["violations"]);
        toast.success(res.data?.message);
      } catch (e: any) {
        if (e.status === 400) {
          console.log(e.response.data?.errors);
          if (Object.keys(e.response.data?.errors).length > 0) {
            (
              Object.keys(
                e.response.data?.errors,
              ) as (keyof RateLimitViolation)[]
            ).forEach((er) => {
              setError(er, {
                type: "manual",
                message: e.response.data?.errors?.[er][0],
              });
            });
          }
        }
        toast.error(e.response?.data?.message);
      }
    },
  });

  return { createViolations: mutate, isLoading };
}
