import type { RegisterFormData } from "@/common/interfaces/register";
import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import toast from "react-hot-toast";
import { useQuery } from "react-query";

export default function useUser(userId: string) {
  const { data, isLoading, error } = useQuery<RegisterFormData, Error>(
    ["user", userId],
    async () => {
      try {
        const res = await request(
          "GET",
          endpoint(`api/v1/users/${userId}`),
          null,
          {
            withCredentials: true,
            withXSRFToken: true,
          },
        );

        if (res.data.success) {
          return res.data?.data;
        } else {
          throw new Error(res.data?.message);
        }
      } catch (e: any) {
        toast.error(e.message);
        throw e;
      }
    },
    {
      enabled: !!userId,
    },
  );

  return { user: data, isLoading, error };
}
