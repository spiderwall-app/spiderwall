import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import toast from "react-hot-toast";
import { useMutation } from "react-query";

export default function useSendResetEmail() {
  const { mutate, isLoading } = useMutation({
    mutationFn: async (email: string) => {
      try {
        const res = await request(
          "POST",
          endpoint("api/v1/auth/forgot-password"),
          { email },
          {
            withCredentials: true,
            withXSRFToken: true,
            skipIntercept: true,
          },
        );

        if (res?.data?.success) {
          toast.success(res.data.message);
        } else {
          throw new Error(res?.data?.message || "Failed to send reset email");
        }
      } catch (e: any) {
        toast.error(e.message);
      }
    },
  });

  return { sendResetEmail: mutate, isLoading };
}
