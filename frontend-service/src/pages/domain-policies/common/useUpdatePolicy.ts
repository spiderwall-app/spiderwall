import type { DomainPolicy } from "@/common/interfaces/Policy";
import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import type { UseFormSetError } from "react-hook-form";
import toast from "react-hot-toast";
import { useMutation, useQueryClient } from "react-query";
// import { useNavigate } from "react-router-dom";

export default function useUpdatePolicy(
  domainId: string,
  setError: UseFormSetError<DomainPolicy>,
) {
  const queryClient = useQueryClient();
  // const navigate = useNavigate();
  const { mutate, isLoading } = useMutation({
    mutationFn: async (data: DomainPolicy) => {
      try {
        const res = await request(
          "PUT",
          endpoint(`api/v1/domain-policies/${domainId}`),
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
        queryClient.invalidateQueries(["policy"]);
        // navigate("/domain-policies");
      } catch (e: any) {
        if (e.status === 400) {
          console.log(e.response.data?.errors);
          if (Object.keys(e.response.data?.errors).length > 0) {
            (
              Object.keys(e.response.data?.errors) as (keyof DomainPolicy)[]
            ).forEach((er) => {
              setError(er, {
                type: "manual",
                message: e.response.data?.errors?.[er][0],
              });
            });
          }
        }
        toast.error(e.message);
      }
    },
  });

  return { updatePolicy: mutate, isLoading };
}
