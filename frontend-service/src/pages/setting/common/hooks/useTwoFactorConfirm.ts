import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import toast from "react-hot-toast";
import { useMutation } from "react-query";

export default function useTwoFactorConfirm() {
  const { mutate, isLoading } = useMutation({
    mutationFn: async (code: string) => {
      try {
        const res = await request(
          "POST",
          endpoint("api/v1/users/twofactor-verify"),
          { code },
          {
            withCredentials: true,
            withXSRFToken: true,
          },
        );

        if (res?.data?.success) {
          return res?.data;
        }
      } catch (e: any) {
        toast.error(e.message);
      }
    },
  });

  return { twoFactorVerify: mutate, isLoading };
}
