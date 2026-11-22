import useTheme from "@/common/hooks/useTheme";
import { X } from "lucide-react";
import type { ReactElement } from "react";

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle: string;
  children: ReactElement | ReactElement[];
}

function Modal({ open, onClose, title, subtitle, children }: Props) {
  const { isDark } = useTheme();
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
      <div
        className={`absolute inset-0 backdrop-blur-sm animate-[fadeIn_0.2s_ease] ${isDark ? "bg-slate-950/70" : "bg-slate-500/30"}`}
        onClick={onClose}
      />
      <div
        className={`relative w-full max-w-lg rounded-2xl border backdrop-blur-2xl shadow-2xl animate-[modalIn_0.25s_cubic-bezier(0.16,1,0.3,1)] ${
          isDark
            ? "border-white/10 bg-slate-900/95 shadow-black/60"
            : "border-slate-200 bg-white/97 shadow-slate-400/30"
        }`}
      >
        <div
          className={`flex items-start justify-between px-6 pt-6 pb-4 border-b ${isDark ? "border-white/5" : "border-slate-200"}`}
        >
          <div>
            <h3
              className={`text-lg font-semibold ${isDark ? "text-slate-100" : "text-slate-900"}`}
              style={{ fontFamily: "var(--font-display)" }}
            >
              {title}
            </h3>
            {subtitle && (
              <p
                className={`text-sm mt-1 ${isDark ? "text-slate-400" : "text-slate-500"}`}
              >
                {subtitle}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className={`p-1 -mr-1 transition-colors ${isDark ? "text-slate-500 hover:text-white" : "text-slate-400 hover:text-slate-900"}`}
          >
            <X size={18} />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

export default Modal;
