import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import toast from "react-hot-toast";
import { useMutation, useQueryClient } from "react-query";

export default function useDeleteAdmin() {
  const queryClient = useQueryClient();
  const { mutate, isLoading, error } = useMutation({
    mutationFn: async (adminId: string) => {
      try {
        const res = await request(
          "DELETE",
          endpoint(`api/v1/admins/${adminId}`),
          null,
          {
            withCredentials: true,
            withXSRFToken: true,
          },
        );

        if (res.data.success) {
          toast.success(res.data?.message);
          queryClient.invalidateQueries(["admins"]);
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

  return { deleteAdmin: mutate, isLoading, error };
}
