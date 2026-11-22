import useTheme from "@/common/hooks/useTheme";
import { AlertTriangle, CheckCircle2, Info, Sparkles, X } from "lucide-react";
import type { ReactElement, ReactNode } from "react";

interface Props {
  tone: "info" | "success" | "warning" | "violet";
  title: string;
  message: string;
  action: string | ReactElement | ReactNode;
  onClose: () => void;
}

const alertTones = {
  info: {
    icon: Info,
    dark: "border-cyan-500/20 bg-cyan-500/10 text-cyan-300",
    light: "border-cyan-200 bg-cyan-50 text-cyan-700",
    iconColor: "text-cyan-400",
  },
  success: {
    icon: CheckCircle2,
    dark: "border-emerald-500/20 bg-emerald-500/10 text-emerald-300",
    light: "border-emerald-200 bg-emerald-50 text-emerald-700",
    iconColor: "text-emerald-400",
  },
  warning: {
    icon: AlertTriangle,
    dark: "border-amber-500/20 bg-amber-500/10 text-amber-300",
    light: "border-amber-200 bg-amber-50 text-amber-700",
    iconColor: "text-amber-400",
  },
  violet: {
    icon: Sparkles,
    dark: "border-violet-500/20 bg-violet-500/10 text-violet-300",
    light: "border-violet-200 bg-violet-50 text-violet-700",
    iconColor: "text-violet-400",
  },
};
function Alert({ tone = "info", title, message, action, onClose }: Props) {
  const { isDark } = useTheme();
  const cfg = alertTones[tone];
  const Icon = cfg.icon;
  return (
    <div
      className={`flex items-start gap-3 rounded-2xl border px-4 py-3.5 ${isDark ? cfg.dark : cfg.light}`}
    >
      <Icon size={18} className={`mt-0.5 shrink-0 ${cfg.iconColor}`} />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium">{title}</p>
        {message && (
          <p className="text-xs mt-0.5 opacity-80 leading-snug">{message}</p>
        )}
        {action && <div className="mt-2.5">{action}</div>}
      </div>
      {onClose && (
        <button
          onClick={onClose}
          className="opacity-60 hover:opacity-100 transition-opacity shrink-0"
        >
          <X size={15} />
        </button>
      )}
    </div>
  );
}

export default Alert;
