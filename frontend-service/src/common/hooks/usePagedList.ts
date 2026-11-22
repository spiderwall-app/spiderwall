import { useQuery } from "react-query";
import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";

type Params = Record<string, string | number | boolean | undefined>;
type Page<T, M> = { data: T[]; total: number; page: number; page_size: number; meta: M };

export default function usePagedList<T, M = Record<string, never>>(
  key: readonly unknown[],
  path: string,
  params: Params,
) {
  return useQuery([...key, params], async () => {
    const response = await request("GET", endpoint(path), undefined, {
      withCredentials: true,
      params,
    });
    return response.data as Page<T, M>;
  }, { retry: false, keepPreviousData: true });
}
