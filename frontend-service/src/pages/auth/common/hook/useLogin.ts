import { AuthenticationTypes } from "@/common/enums/auth";

import { authenticate } from "@/store/slices/user";
import { useDispatch } from "react-redux";
import { useMutation } from "react-query";
import { request } from "@/common/utils/request";
import { endpoint } from "@/common/utils/helpers";
import type { LoginForm } from "@/common/interfaces/auth";
import type { UseFormSetError } from "react-hook-form";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
// import { useQueryClient } from "react-query";

export function useLogin() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { isLoading, mutate, isError } = useMutation({
    mutationFn: async (data: {
      data: LoginForm;
      setError: UseFormSetError<LoginForm>;
    }) => {
      try {
        const response = await request(
          "post",
          endpoint("api/v1/auth/login"),
          data.data,
          {
            headers: {
              Accept: "application/json",
            },
            withCredentials: true,
            withXSRFToken: true,
            skipIntercept: true,
          },
        );

        if (!response.data?.success) {
          throw new Error(response?.data.message);
        }

        if (response.data?.success && response.data?.two_factor_enable) {
          navigate(`/twofactor-verify?email=${response.data?.email}`);
          return;
        }

        const user = response.data?.user;

        dispatch(
          authenticate({
            type: AuthenticationTypes.TOKEN,
            user: response.data?.user,
            authenticated: true,
          }),
        );
        if (user?.role === "ADMIN") {
          navigate("/admin-dashboard");
        }
        navigate("/");
      } catch (e: any) {
        toast.error(e.message);
      }
    },
  });

  return { login: mutate, isLoading, isError };
}
