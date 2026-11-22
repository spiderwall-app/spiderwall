import axios, { AxiosError, type AxiosRequestConfig, type Method } from "axios";
import { defaultHeaders } from "../queries/common/headers";
import type { ValidationBag } from "../interfaces/validation-bag";
import { $refetch } from "@/common/hooks/useRefetch";
import toast from "react-hot-toast";
import { endpoint } from "./helpers";

const client = axios.create();
export function checkJsonObject(text: string) {
  try {
    const parsedJson = text && JSON.parse(text);

    return parsedJson;
  } catch (e) {
    return false;
  }
}

// Create a client without interceptors
const noInterceptClient = axios.create();
let refreshSession: Promise<void> | null = null;

client.interceptors.response.use(
  (response) => {
    const payload = checkJsonObject(response.config.data);
    const requestMethod = response.config.method;

    if (
      requestMethod === "put" ||
      (requestMethod === "post" && payload?.action === "delete") ||
      requestMethod === "delete"
    ) {
      $refetch(["activities"]);
    }

    return response;
  },
  async (error: AxiosError<ValidationBag>) => {
    if (error.code === "ERR_NETWORK") {
      toast.error("server_not_reachable");
      return Promise.reject(error);
    }

    const config = error.config;
    const authAction = config?.url?.includes("/api/v1/auth/") && !config.url.includes("/check-auth");
    if (error.response?.status === 401 && config && !authAction && !config.url?.includes("/token/refresh")) {
      refreshSession ??= noInterceptClient.post(endpoint("api/v1/token/refresh"), {}, {
        withCredentials: true,
        withXSRFToken: true,
      }).then(() => undefined).finally(() => { refreshSession = null; });
      try {
        await refreshSession;
        return await noInterceptClient(config);
      } catch {
        return Promise.reject(error);
      }
    }

    return Promise.reject(error);
  },
);

export function request(
  method: Method,
  url: string,
  data?: any,
  config?: AxiosRequestConfig & { skipIntercept?: boolean },
) {
  const axiosClient = config?.skipIntercept ? noInterceptClient : client;
  return axiosClient({
    method,
    url,
    data,
    ...config,
    headers: { ...defaultHeaders(), ...config?.headers },
    signal: config?.signal,
  });
}
