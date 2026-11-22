import useTheme from "@/common/hooks/useTheme";
import { Loader2 } from "lucide-react";

function SectionLoader({ label = "Loading..." }) {
  const { isDark } = useTheme();
  return (
    <div
      className={`absolute inset-0 z-30 flex flex-col items-center justify-center gap-2.5 rounded-2xl backdrop-blur-sm animate-[fadeIn_0.2s_ease] ${
        isDark ? "bg-slate-950/50" : "bg-white/60"
      }`}
    >
      <Loader2 size={22} className="text-violet-400" />
      <p
        className={`text-xs font-medium ${isDark ? "text-slate-400" : "text-slate-500"}`}
      >
        {label}
      </p>
    </div>
  );
}

export default SectionLoader;
