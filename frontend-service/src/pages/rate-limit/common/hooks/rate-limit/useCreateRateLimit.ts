import type { RateLimit } from "@/common/interfaces/rateLimit";
import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import type { UseFormSetError } from "react-hook-form";
import toast from "react-hot-toast";
import { useMutation, useQueryClient } from "react-query";

export default function useCreateRateLimit(
  setError: UseFormSetError<RateLimit>,
) {
  const queryCLient = useQueryClient();
  const { mutate, isLoading } = useMutation({
    mutationFn: async (data: RateLimit) => {
      try {
        const res = await request(
          "POST",
          endpoint("api/v1/rate-limit/"),
          { ...data },
          {
            withCredentials: true,
            withXSRFToken: true,
          },
        );

        if (!res.data.success) {
          throw new Error(res.data?.message);
        }
        queryCLient.invalidateQueries(["rate-limits"]);
        toast.success(res.data?.message);
      } catch (e: any) {
        if (e.status === 400) {
          console.log(e.response.data?.errors);
          if (Object.keys(e.response.data?.errors).length > 0) {
            (
              Object.keys(e.response.data?.errors) as (keyof RateLimit)[]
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

  return { createRateLimit: mutate, isLoading };
}
