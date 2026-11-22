import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import { useMutation, useQueryClient } from "react-query";
import { useNavigate } from "react-router-dom";

export default function useLogout() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { mutate, isLoading, isError } = useMutation({
    mutationFn: async () => {
      const res = await request("POST", endpoint("api/v1/auth/logout"), null, {
        withCredentials: true,
      });

      if (res.status !== 204) {
        throw new Error("Ops an error occur!");
      } else {
        queryClient.invalidateQueries(["check-auth"]).then(() => {
          navigate("/login");
        });
      }
    },
  });

  return { logout: mutate, isLoading, isError };
}
