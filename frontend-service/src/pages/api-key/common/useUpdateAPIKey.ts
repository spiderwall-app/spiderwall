import type { APIKey } from "@/common/interfaces/ApiKey";
import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import type { UseFormSetError } from "react-hook-form";
import toast from "react-hot-toast";
import { useMutation, useQueryClient } from "react-query";
import { useNavigate } from "react-router-dom";

export default function useUpdateAPIKey(
  apiKeyId: string,
  setError: UseFormSetError<APIKey>,
) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { mutate, isLoading } = useMutation({
    mutationFn: async (data: APIKey) => {
      try {
        const res = await request(
          "PUT",
          endpoint(`api/v1/api-keys/${apiKeyId}`),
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
        queryClient.invalidateQueries(["apiKeys"]);
        navigate("/api-keys");
      } catch (e: any) {
        if (e.status === 400) {
          console.log(e.response.data?.errors);
          if (Object.keys(e.response.data?.errors).length > 0) {
            (Object.keys(e.response.data?.errors) as (keyof APIKey)[]).forEach(
              (er) => {
                setError(er, {
                  type: "manual",
                  message: e.response.data?.errors?.[er][0],
                });
              },
            );
          }
        }
        toast.error(e.message);
      }
    },
  });

  return { updateAPIKey: mutate, isLoading };
}
