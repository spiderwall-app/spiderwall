import useTheme from "@/common/hooks/useTheme";
import { ChevronRight, Home } from "lucide-react";

interface Props {
  items: Array<{
    label: string;
    onClick: () => void;
  }>;
}

function Breadcrumbs({ items }: Props) {
  const { isDark } = useTheme();
  return (
    <div className="flex items-center gap-1.5 text-xs">
      {items.map((item, i: number) => {
        const isLast = i === items.length - 1;
        return (
          <span key={i} className="flex items-center gap-1.5">
            {i === 0 && (
              <Home
                size={12}
                className={isDark ? "text-slate-500" : "text-slate-400"}
              />
            )}
            <button
              onClick={item.onClick}
              disabled={isLast || !item.onClick}
              className={`transition-colors ${
                isLast
                  ? isDark
                    ? "text-slate-200 font-medium cursor-default"
                    : "text-slate-700 font-medium cursor-default"
                  : isDark
                    ? "text-slate-500 hover:text-slate-300"
                    : "text-slate-400 hover:text-slate-600"
              }`}
            >
              {item.label}
            </button>
            {!isLast && (
              <ChevronRight
                size={12}
                className={isDark ? "text-slate-600" : "text-slate-300"}
              />
            )}
          </span>
        );
      })}
    </div>
  );
}

export default Breadcrumbs;
