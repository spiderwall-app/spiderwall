import type { RegisterFormData } from "@/common/interfaces/register";
import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import { useMutation } from "react-query";

export default function useRegister() {
  const { mutate, isLoading } = useMutation({
    mutationFn: async (data: RegisterFormData) => {
      try {
        const res = await request(
          "POST",
          endpoint("api/v1/auth/register"),
          { ...data },
          {
            withCredentials: true,
            withXSRFToken: true,
            skipIntercept: true,
          },
        );

        if (res?.data?.success) {
          return res.data.message;
        }
      } catch (e: any) {
        const status = e?.status || e?.response?.status;
        const data = e?.data || e?.response?.data;

        if (status === 400) {
          const errors = {
            message: data?.message || "Failed to register",
            validationErrors: data?.errors || {},
          };
          const error = new Error(errors.message);
          Object.assign(error, {
            validationErrors: errors.validationErrors,
            status,
          });
          throw error;
        } else {
          throw new Error(e?.message || "An unexpected error occurred");
        }
      }
    },
  });

  return { registerUser: mutate, isLoading };
}
