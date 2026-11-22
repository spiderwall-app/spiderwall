import type { TwoFactorVerify } from "@/common/interfaces/twofactor-verify";
import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import toast from "react-hot-toast";
import { useMutation } from "react-query";

export default function useTwoFactorVerify(path:string) {
  const { mutate, isLoading } = useMutation({
    mutationFn: async (data: TwoFactorVerify) => {
      try {
        const res = await request(
          "POST",
          endpoint(`api/v1/auth/${path}`),
          { ...data },
          {
            withCredentials: true,
            withXSRFToken: true,
            skipIntercept: true,
          },
        );

        if (res?.data?.success) {
          return res?.data;
        } else {
          throw new Error(res?.data.message);
        }
      } catch (e: any) {
        toast.error(e.message);
      }
    },
  });

  return { twoFactorVerify: mutate, isLoading };
}
