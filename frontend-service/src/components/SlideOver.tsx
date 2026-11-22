import useTheme from "@/common/hooks/useTheme";
import { useEffect, type ReactElement, type ReactNode } from "react";

interface Props {
  open: boolean;
  onClose: () => void;
  children: ReactElement | ReactElement[] | string | ReactNode;
  width?: string;
}

function SlideOver({ open, onClose, children, width = "max-w-md" }: Props) {
  const { isDark } = useTheme();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <div
      className={`fixed inset-0 z-[95] ${open ? "pointer-events-auto" : "pointer-events-none"}`}
      aria-hidden={!open}
    >
      <div
        className={`absolute inset-0 backdrop-blur-sm transition-opacity duration-300 ${isDark ? "bg-slate-950/70" : "bg-slate-500/30"} ${
          open ? "opacity-100" : "opacity-0"
        }`}
        onClick={onClose}
      />
      <div
        className={`absolute top-0 right-0 h-full w-full ${width} border-l backdrop-blur-2xl shadow-2xl flex flex-col transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          open ? "translate-x-0" : "translate-x-full"
        } ${isDark ? "border-white/10 bg-slate-900/95 shadow-black/60" : "border-slate-200 bg-white/97 shadow-slate-400/30"}`}
      >
        {children}
      </div>
    </div>
  );
}

export default SlideOver;
