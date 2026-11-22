import { createContext, type ReactElement } from "react";

const ToastContext = createContext({
  addToast: (_type: string, _title: string, _nessage?: string) => {},
});

import useTheme from "@/common/hooks/useTheme";
import { useRef, useState } from "react";
import { X, AlertTriangle, Info, CheckCircle2 } from "lucide-react";

interface Props {
  children: ReactElement | ReactElement[];
}

function ToastProvider({ children }: Props) {
  const { isDark } = useTheme();
  const [toasts, setToasts] = useState<
    Array<{
      id: number;
      type: "success" | "error" | "info";
      title: string;
      message: string;
    }>
  >([]);
  const idRef = useRef(0);

  const addToast = (
    type: "success" | "error" | "info",
    title: string,
    message: string,
  ) => {
    const id = ++idRef.current;
    setToasts((t) => [...t, { id, type, title, message }]);
    setTimeout(() => {
      setToasts((t) => t.filter((x) => x.id !== id));
    }, 3800);
  };

  const dismiss = (id: number) =>
    setToasts((t) => t.filter((x) => x.id !== id));

  const icons = {
    success: <CheckCircle2 size={18} className="text-emerald-400" />,
    error: <AlertTriangle size={18} className="text-rose-400" />,
    info: <Info size={18} className="text-cyan-400" />,
  };
  const bar = {
    success: "bg-emerald-400",
    error: "bg-rose-400",
    info: "bg-cyan-400",
  };

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      <div className="fixed top-5 left-1/2! transform  -translate-x-1/2!  z-[100] flex flex-col gap-3 w-[340px] max-w-[92vw]">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`relative overflow-hidden rounded-xl border backdrop-blur-xl shadow-2xl px-4 py-3 flex items-start gap-3 animate-[toastIn_0.35s_ease] ${
              isDark
                ? "border-white/10 bg-slate-900/90 shadow-black/50"
                : "border-slate-200 bg-white/95 shadow-slate-400/20"
            }`}
          >
            <div className="mt-0.5">{icons[t.type]}</div>
            <div className="flex-1 min-w-0">
              <p
                className={`text-sm font-semibold ${isDark ? "text-slate-100" : "text-slate-900"}`}
              >
                {t.title}
              </p>
              {t.message && (
                <p
                  className={`text-xs mt-0.5 leading-snug ${isDark ? "text-slate-400" : "text-slate-500"}`}
                >
                  {t.message}
                </p>
              )}
            </div>
            <button
              onClick={() => dismiss(t.id)}
              className={
                isDark
                  ? "text-slate-500 hover:text-slate-200 transition-colors"
                  : "text-slate-400 hover:text-slate-700 transition-colors"
              }
            >
              <X size={15} />
            </button>
            <div
              className={`absolute bottom-0 left-0 h-0.5 ${bar[t.type]} animate-[shrink_3.8s_linear_forwards]`}
            />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export { ToastContext, ToastProvider };
