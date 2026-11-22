import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import { useMutation } from "react-query";

export default function useResetPassword() {
  const { mutate, isLoading } = useMutation({
    mutationFn: async (data: {
      password: string;
      token: string;
      confirm_password: string;
    }) => {
      try {
        const res = await request(
          "POST",
          endpoint("api/v1/auth/reset-password"),
          { ...data },
          {
            withCredentials: true,
            withXSRFToken: true,
            skipIntercept: true,
          },
        );

        if (res?.data?.success) {
          return res.data.message;
        } else {
          const errors = {
            message: res?.data?.message || "Failed to reset password",
            validationErrors: res?.data?.errors || {},
          };
          throw new Error(JSON.stringify(errors));
        }
      } catch (e: any) {
        throw new Error(e.message);
      }
    },
  });

  return { resetPassword: mutate, isLoading };
}
