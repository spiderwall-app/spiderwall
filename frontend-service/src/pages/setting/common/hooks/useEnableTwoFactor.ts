import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import toast from "react-hot-toast";
import { useMutation } from "react-query";

export default function useEnableTwoFactor() {
  const { mutateAsync, isLoading, data } = useMutation({
    mutationFn: async (status: boolean) => {
      try {
        const res = await request(
          "POST",
          endpoint("api/v1/users/twofactor-enable"),
          { status },
          {
            withCredentials: true,
            withXSRFToken: true,
          },
        );

        if (res?.data?.success) {
          return {
            status: res.data.status,
            url: res.data.url,
            secret: res.data.secret,
            message: res.data.message,
          };
        }
      } catch (e: any) {
        toast.error(e.message);
      }
    },
  });

  return { twoFactorData: data, twoFactorEnable: mutateAsync, isLoading };
}
