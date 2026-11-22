import type { RateLimitViolation } from "@/common/interfaces/rate-limit-violation";
import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import type { UseFormSetError } from "react-hook-form";
import toast from "react-hot-toast";
import { useMutation, useQueryClient } from "react-query";
import { useNavigate } from "react-router-dom";

export default function useUpdateRateLimitViolation(
  ruldId: string,
  setError: UseFormSetError<RateLimitViolation>,
) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { mutate, isLoading } = useMutation({
    mutationFn: async (data: RateLimitViolation) => {
      try {
        const res = await request(
          "PUT",
          endpoint(`api/v1/rate-limit/violation/${ruldId}`),
          { ...data },
          {
            withCredentials: true,
            withXSRFToken: true,
          },
        );

        if (!res.data.success) {
          throw new Error(res.data?.message);
        }

        toast.success(res.data?.message);
        queryClient.invalidateQueries(["violations"]);
        navigate("/rate-limit/violation");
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

  return { updateViolations: mutate, isLoading };
}
