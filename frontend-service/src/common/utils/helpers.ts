import {
  AlertTriangle,
  CheckCircle2,
  FileArchive,
  FileIcon,
  FileText,
  Film,
  ImageIcon,
  Music2,
} from "lucide-react";
import type { AxiosRequestHeaders, AxiosResponse, Method } from "axios";
import dayjs from "dayjs";
import { request } from "./request";
import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import type { DashboardDomain } from "../interfaces/dashboard";
export const BaseURL = () => import.meta.env.BASE_URL;

export function route(
  path: string,
  parts: Record<string, unknown> = {},
): string {
  let url = path;

  for (const part in parts) {
    url = url.replace(`:${part}`, parts[part] as string);
  }

  return url;
}

export function routeWithOrigin(
  path: string,
  parts: Record<string, unknown> = {},
): string {
  const origin = window.location.origin;
  const isHashRouter = import.meta.env.VITE_ROUTER === "hash";

  const updatedOrigin = isHashRouter ? `${origin}/#` : origin;

  let url = `${updatedOrigin}${path}`;

  for (const part in parts) {
    url = url.replace(`:${part}`, parts[part] as string);
  }

  return url;
}

export function formatBytes(bytes: number) {
  if (!bytes || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.min(
    units.length - 1,
    Math.floor(Math.log(bytes) / Math.log(1024)),
  );
  const val = bytes / Math.pow(1024, i);
  return `${val >= 10 || i === 0 ? Math.round(val) : val.toFixed(1)} ${units[i]}`;
}

export function formatDate(iso: string) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function timeAgo(iso: string) {
  if (!iso) return "";
  const t = new Date(iso).getTime();
  if (isNaN(t)) return "";
  const diff = Date.now() - t;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(iso);
}

export function fileKind(type = "", name = "") {
  const t = (type || "").toLowerCase();
  const ext = (name || "")?.split(".")?.pop()?.toLowerCase();
  if (t.startsWith("image/")) return "image";
  if (t.startsWith("video/")) return "video";
  if (t.startsWith("audio/")) return "audio";
  if (t.includes("pdf")) return "pdf";
  if (["zip", "rar", "7z", "tar", "gz"].includes(ext as string))
    return "archive";
  return "file";
}

export const fileKindConfig = {
  image: { icon: ImageIcon, tone: "violet" },
  video: { icon: Film, tone: "cyan" },
  audio: { icon: Music2, tone: "emerald" },
  pdf: { icon: FileText, tone: "rose" },
  archive: { icon: FileArchive, tone: "amber" },
  file: { icon: FileIcon, tone: "neutral" },
};
export function exportCsv<T extends object>(
  rows: Array<T>,
  columns: (keyof T)[],
) {
  const headers = columns.map(String);
  const lines = rows.map((r) =>
    columns
      .map((key) => `"${String(r[key] ?? "").replace(/"/g, '""')}"`)
      .join(","),
  );
  const csv = [headers.join(","), ...lines].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "team-members.csv";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
const MOCK_TEAM_DIRECTORY = [
  { value: "amara", label: "Amara Okafor", sub: "Admin · Design" },
  { value: "liam", label: "Liam Chen", sub: "Editor · Engineering" },
  { value: "sofia", label: "Sofia Rossi", sub: "Viewer · Marketing" },
  { value: "kenji", label: "Kenji Watanabe", sub: "Editor · Engineering" },
  { value: "priya", label: "Priya Nair", sub: "Admin · Operations" },
  { value: "diego", label: "Diego Fernandez", sub: "Viewer · Sales" },
  { value: "noah", label: "Noah Williams", sub: "Editor · Product" },
  { value: "mei", label: "Mei Lin", sub: "Viewer · Design" },
];

export function mockSearchDirectory(query: string) {
  return new Promise((resolve) => {
    setTimeout(() => {
      const q = query.trim().toLowerCase();
      resolve(
        q
          ? MOCK_TEAM_DIRECTORY.filter((p) => p.label.toLowerCase().includes(q))
          : MOCK_TEAM_DIRECTORY,
      );
    }, 650);
  });
}

export function computeStrength(pw: string) {
  if (!pw) return 0;
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;

  return score;
}
export const strengthLabels = ["Very weak", "Weak", "Fair", "Good", "Strong"];
export const strengthColors = [
  "bg-rose-500",
  "bg-rose-500",
  "bg-amber-500",
  "bg-cyan-500",
  "bg-emerald-500",
];

export function seededRandom(seed: number) {
  let t = seed + 0x6d2b79f5;
  return function () {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function isHosted(): boolean {
  return import.meta.env.VITE_IS_HOSTED === "true";
}

export function isDevCalendarEnabled(): boolean {
  return import.meta.env.DEV && import.meta.env.VITE_DEV_CALENDAR === "true";
}

export function isCalendarConnectionAvailable(): boolean {
  return isHosted() || isDevCalendarEnabled();
}

export function isSelfHosted(): boolean {
  return !isHosted();
}

export function apiEndpoint(): string {
  if (isHosted()) {
    return import.meta.env.VITE_HOSTED_API_URL || "/";
  }

  return import.meta.env.VITE_API_URL || "/";
}

export function endpoint(endpoint: string, params = {}): string {
  return apiEndpoint() + route(endpoint, params).replace(/^\/+/, "");
}

export function mediaEndpoint(path: string): string {
  return /^https?:\/\//i.test(path) ? path : endpoint(path);
}

export function fetcher(
  url: string,
  headers?: AxiosRequestHeaders,
  method: Method = "GET",
): Promise<AxiosResponse> {
  return request(method, url, {}, { headers });
}

export function classNames(...classes: any) {
  return classes.filter(Boolean).join(" ");
}

export function date(date: number | string, format: string) {
  if (date === 0 || date === "" || date === undefined) {
    return "";
  }

  if (typeof date === "number") {
    return dayjs.unix(date).format(format);
  }

  return dayjs(date).format(format);
}

export function previewEndpoint(endpoint: string, params = {}): string {
  if (isHosted()) {
    return "https://preview.invoicing.co" + route(endpoint, params);
  }

  return apiEndpoint() + route(endpoint, params);
}

export function isDemo() {
  const endpoint = import.meta.env.VITE_DEMO_ENDPOINT;

  return endpoint === apiEndpoint();
}

export function isProduction() {
  return import.meta.env.PROD;
}

export function checkJsonObject(text: string) {
  try {
    const parsedJson = text && JSON.parse(text);

    return parsedJson;
  } catch (e) {
    return false;
  }
}

export function buildUrl(
  endpoint: string,
  domainId: number | string,
  params: Record<string, string | number | boolean | undefined> = {},
) {
  const search = new URLSearchParams();

  search.set("domain", String(domainId));

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined) {
      search.set(key, String(value));
    }
  });

  return `${endpoint}?${search.toString()}`;
}
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
export function getSeverityClass(severity: string) {
  switch (severity.toUpperCase()) {
    case "CRITICAL":
      return "bg-red-500/10 text-red-600";

    case "HIGH":
      return "bg-orange-500/10 text-orange-600";

    case "MEDIUM":
      return "bg-yellow-500/10 text-yellow-600";

    case "LOW":
      return "bg-blue-500/10 text-blue-600";

    default:
      return "bg-muted text-muted-foreground";
  }
}
export function formatTime(date: string) {
  return new Date(date).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}
export function getDomainStatus(domain: DashboardDomain) {
  if (domain.status === "protected") {
    return {
      label: "Protected",
      className: "bg-emerald-500/10 text-emerald-600",
      icon: CheckCircle2,
    };
  }

  return {
    label: "Attention",
    className: "bg-orange-500/10 text-orange-600",
    icon: AlertTriangle,
  };
}

export function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US", {
    notation: value >= 1000000 ? "compact" : "standard",
    maximumFractionDigits: 1,
  }).format(value);
}
