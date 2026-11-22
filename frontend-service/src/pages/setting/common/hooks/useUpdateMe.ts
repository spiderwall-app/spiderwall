import type { Profile } from "@/common/interfaces/profile";
import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import type { UseFormSetError } from "react-hook-form";
import toast from "react-hot-toast";
import { useMutation, useQueryClient } from "react-query";

export default function useUpdateMe(setError: UseFormSetError<Profile>) {
  const queryClient = useQueryClient();

  const { mutate, isLoading, isError } = useMutation({
    mutationFn: async (data: Profile) => {
      const formData = new FormData();

      (Object.keys(data) as (keyof Profile)[]).forEach((d) => {
        if (
          d === "profile_image" &&
          (typeof data[d] === "string" || !data[d])
        ) {
          return;
        }
        formData.append(d, data?.[d]);
      });

      try {
        const res = await request(
          "POST",
          endpoint("api/v1/users/me"),
          formData,
          {
            withCredentials: true,
            withXSRFToken: true,
          },
        );

        if (res.data.success) {
          queryClient.invalidateQueries(["profile"]);
          toast.success(res.data?.message);
        } else {
          if (Object.keys(res.data.errors).length > 0) {
            (Object.keys(res.data.errors) as (keyof Profile)[]).forEach(
              (er) => {
                setError(er, res.data?.[er]);
              },
            );
          }
        }
      } catch (e: any) {
        toast.error(e.message);
      }
    },
  });

  return { updateMe: mutate, isLoading, isError };
}
