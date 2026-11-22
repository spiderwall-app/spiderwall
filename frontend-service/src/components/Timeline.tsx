import useTheme from "@/common/hooks/useTheme";
import type { LucideIcon } from "lucide-react";

interface Props {
  items: Array<{
    icon: LucideIcon;
    color: string;
    title: string;
    time: string;
  }>;
}

function Timeline({ items }: Props) {
  const { isDark } = useTheme();
  return (
    <div className="space-y-0">
      {items.map((item, i) => {
        const isLast = i === items.length - 1;
        const Icon = item.icon;
        return (
          <div key={i} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span
                className={`w-7 h-7 rounded-full border flex items-center justify-center shrink-0 ${
                  isDark
                    ? "border-white/10 bg-white/5"
                    : "border-slate-200 bg-slate-50"
                }`}
              >
                <Icon
                  size={13}
                  className={
                    item.color || (isDark ? "text-slate-400" : "text-slate-500")
                  }
                />
              </span>
              {!isLast && (
                <span
                  className={`w-px flex-1 my-1 ${isDark ? "bg-white/10" : "bg-slate-200"}`}
                />
              )}
            </div>
            <div className={`min-w-0 ${isLast ? "" : "pb-4"}`}>
              <p
                className={`text-sm ${isDark ? "text-slate-200" : "text-slate-700"}`}
              >
                {item.title}
              </p>
              <p
                className={`text-xs mt-0.5 ${isDark ? "text-slate-500" : "text-slate-400"}`}
              >
                {item.time}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default Timeline;
