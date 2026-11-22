import useTheme from "@/common/hooks/useTheme";
import { ShieldAlert } from "lucide-react";

interface Props {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  tone?: "rose" | "violet";
}

function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = "Confirm",
  tone = "rose",
}: Props) {
  const { isDark } = useTheme();
  if (!open) return null;

  const toneCfg = {
    rose: {
      btn: "bg-(--brand-primary) hover:bg-(--brand-primary-hover)",
      icon: "text-rose-400",
      iconBg: isDark
        ? "bg-rose-500/10 border-rose-500/20"
        : "bg-rose-50 border-rose-200",
    },
    violet: {
      btn: "bg-(--brand-primary) hover:bg-(--brand-primary-hover)",
      icon: "text-violet-400",
      iconBg: isDark
        ? "bg-violet-500/10 border-violet-500/20"
        : "bg-violet-50 border-violet-200",
    },
  }[tone];
  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center p-4">
      <div
        className={`absolute inset-0 backdrop-blur-sm animate-[fadeIn_0.2s_ease] ${isDark ? "bg-slate-950/70!" : "bg-slate-500/30"!}`}
        onClick={onClose}
      />
      <div
        className={`relative w-full max-w-sm rounded-2xl border backdrop-blur-2xl shadow-2xl p-6 animate-[modalIn_0.25s_cubic-bezier(0.16,1,0.3,1)] ${
          isDark
            ? "border-white/10 bg-slate-900/95 shadow-black/60"
            : "border-slate-200 bg-white/97 shadow-slate-400/30"
        }`}
      >
        <div className="w-full flex justify-center">
          <div
            className={`w-11 h-11 rounded-xl border flex items-center justify-center mb-4 ${toneCfg.iconBg}`}
          >
            <ShieldAlert size={20} className={toneCfg.icon} />
          </div>
        </div>
        <h3
          className={`text-base font-semibold ${isDark ? "text-slate-100" : "text-slate-900"}`}
        >
          {title}
        </h3>
        {message && (
          <p
            className={`text-sm mt-1.5 ${isDark ? "text-slate-400" : "text-slate-500"}`}
          >
            {message}
          </p>
        )}
        <div className="flex items-center gap-2 mt-5">
          <button
            onClick={onClose}
            className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition-colors ${
              isDark
                ? "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
                : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            Cancel
          </button>
          <button
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`flex-1 py-2.5 rounded-xl text-sm font-medium text-white shadow-lg transition-all ${toneCfg.btn}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmDialog;
