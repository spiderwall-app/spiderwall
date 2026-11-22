import type { Domain } from "@/common/interfaces/domain";
import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import type { UseFormSetError } from "react-hook-form";
import toast from "react-hot-toast";
import { useMutation, useQueryClient } from "react-query";
import { useNavigate } from "react-router-dom";

export default function useCreateDomain(setError: UseFormSetError<Domain>) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { mutate, isLoading } = useMutation({
    mutationFn: async (data: Domain) => {
      try {
        const res = await request(
          "POST",
          endpoint("api/v1/domains/"),
          { ...data },
          {
            withCredentials: true,
            withXSRFToken: true,
          },
        );

        if (!res.data.success) {
          throw new Error(res.data?.message);
        }
        queryClient.invalidateQueries(["domains"]);
        navigate("/domains");
        toast.success(res.data?.message);
      } catch (e: any) {
        if (e.status === 400) {
          if (Object.keys(e.response.data?.errors).length > 0) {
            (Object.keys(e.response.data?.errors) as (keyof Domain)[]).forEach(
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

  return { createDomain: mutate, isLoading };
}
