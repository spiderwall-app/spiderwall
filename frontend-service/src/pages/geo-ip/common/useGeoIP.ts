import type { GeoIp } from "@/common/interfaces/GeoIp";
import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import toast from "react-hot-toast";
import { useQuery } from "react-query";

export default function useGeoIP(geoId: string) {
  const { data, isLoading, error } = useQuery<GeoIp, void>(
    ["geoIp", geoId],
    async () => {
      try {
        const res = await request(
          "GET",
          endpoint(`api/v1/geo-ips/${geoId}`),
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
      enabled: !!geoId,
    },
  );

  return { geoIp: data, isLoading, error };
}
