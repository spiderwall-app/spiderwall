import type { RegisterFormData } from "@/common/interfaces/register";
import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import type { UseFormSetError } from "react-hook-form";
import toast from "react-hot-toast";
import { useMutation, useQueryClient } from "react-query";
import { useNavigate } from "react-router-dom";

export default function useUpdateAdmin(
  adminId: string,
  setError: UseFormSetError<RegisterFormData>,
) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { mutate, isLoading } = useMutation({
    mutationFn: async (data: RegisterFormData) => {
      try {
        const res = await request(
          "PUT",
          endpoint(`api/v1/admins/${adminId}`),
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
        queryClient.invalidateQueries(["admins"]);
        navigate("/admins");
      } catch (e: any) {
        if (e.status === 400) {
          console.log(e.response.data?.errors);
          if (Object.keys(e.response.data?.errors).length > 0) {
            (
              Object.keys(e.response.data?.errors) as (keyof RegisterFormData)[]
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

  return { updateAdmin: mutate, isLoading };
}
