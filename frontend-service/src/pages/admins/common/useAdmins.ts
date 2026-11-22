import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import toast from "react-hot-toast";
import { useQuery } from "react-query";

export default function useAdmins() {
  const { data, isLoading, refetch } = useQuery({
    queryKey: "admins",
    queryFn: async () => {
      try {
        const res = await request("GET", endpoint("api/v1/admins"), null, {
          withCredentials: true,
          withXSRFToken: true,
        });

        if (res.data.success) {
          return res.data?.data;
        } else {
          throw new Error(res.data?.message);
        }
      } catch (e: any) {
        toast.error(e.message);
      }
    },
  });

  return { admins: data, isLoading, refetch };
}
