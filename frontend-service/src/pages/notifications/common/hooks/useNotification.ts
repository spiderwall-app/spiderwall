import type { Notification } from "@/common/interfaces/Notification";
import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import toast from "react-hot-toast";
import { useQuery } from "react-query";

export default function useNotification(notificationId: string) {
  const { data, isLoading, error } = useQuery<Notification, void>(
    ["notification", notificationId],
    async () => {
      try {
        const res = await request(
          "GET",
          endpoint(`api/v1/notifications/${notificationId}`),
          null,
          {
            withCredentials: true,
            withXSRFToken: true,
          },
        );

        if (res.data.success) {
          return res.data?.data;
        } else {
          throw new Error(res.data?.message);
        }
      } catch (e: any) {
        toast.error(e.message);
      }
    },
    {
      enabled: !!notificationId,
    },
  );

  return { notification: data, isLoading, error };
}
