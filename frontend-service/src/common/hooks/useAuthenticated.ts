import { request } from "../utils/request";
import { endpoint } from "../utils/helpers";
import { useQuery } from "react-query";
import { useDispatch, useSelector } from "react-redux";
import type { RootState } from "@/store/store";
import { authenticate } from "@/store/slices/user";
import { AuthenticationTypes } from "../enums/auth";
import toast from "react-hot-toast";

export function useAuthenticated() {
  const dispatch = useDispatch();
  const user = useSelector((state: RootState) => state.user);

  const query = useQuery({
    queryKey: ["check-auth"],
    queryFn: async () => {
      try {
        const response = await request(
          "get",
          endpoint("api/v1/auth/check-auth"),
          null,
          {
            withCredentials: true,
            withXSRFToken: true,
          },
        );

        dispatch(
          authenticate({
            type: AuthenticationTypes.TOKEN,
            user: response.data.user,
            authenticated: true,
          }),
        );
      } catch (e: any) {
        if (e.response?.status === 401) {
          dispatch(
            authenticate({
              type: AuthenticationTypes.TOKEN,
              user: {},
              authenticated: false,
            }),
          );
        } else {
          toast.error(e.message);
        }
      }
    },
    retry: false,
  });

  return {
    authenticated: user.authenticated,
    loading: query.isLoading,
    user: user.user,
  };
}
