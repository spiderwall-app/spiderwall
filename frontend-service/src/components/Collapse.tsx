import useTheme from "@/common/hooks/useTheme";
import { ChevronDown } from "lucide-react";
import { useState, type ReactElement, type ReactNode } from "react";

interface Props {
  title: string;
  icon: ReactNode;
  defaultOpen: boolean;
  children: ReactElement | ReactNode | ReactElement[] | string;
  badge: ReactNode;
}

function Collapse({
  title,
  icon,
  defaultOpen = false,
  children,
  badge,
}: Props) {
  const { isDark } = useTheme();
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div
      className={`border rounded-xl overflow-hidden ${isDark ? "border-white/10 bg-white/[0.02]" : "border-slate-200 bg-slate-900/[0.015]"}`}
    >
      <button
        onClick={() => setOpen((o) => !o)}
        className={`w-full flex items-center justify-between px-4 py-3 transition-colors ${isDark ? "hover:bg-white/[0.03]" : "hover:bg-slate-900/[0.03]"}`}
      >
        <span
          className={`flex items-center gap-2.5 text-sm font-medium ${isDark ? "text-slate-200" : "text-slate-700"}`}
        >
          {icon}
          {title}
          {badge && (
            <span className="text-[11px] px-1.5 py-0.5 rounded-md bg-violet-500/15 text-violet-500 font-semibold">
              {badge}
            </span>
          )}
        </span>
        <ChevronDown
          size={16}
          className={`transition-transform duration-300 ${isDark ? "text-slate-500" : "text-slate-400"} ${open ? "rotate-180" : ""}`}
        />
      </button>
      <div
        style={{
          display: "grid",
          gridTemplateRows: open ? "1fr" : "0fr",
          transition: "grid-template-rows 0.28s ease",
        }}
      >
        <div className="overflow-hidden">
          <div className="px-4 pb-4 pt-1">{children}</div>
        </div>
      </div>
    </div>
  );
}

export default Collapse;
