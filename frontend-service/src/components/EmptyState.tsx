import useTheme from "@/common/hooks/useTheme";
import { Inbox, type LucideIcon } from "lucide-react";
import type { ReactElement } from "react";

interface Props {
  icon: LucideIcon;
  title: string;
  message: string;
  action?: string | ReactElement | ReactElement[];
}

function EmptyState({
  icon: Icon = Inbox,
  title = "Nothing here",
  message = "",
  action = "",
}: Props) {
  const { isDark } = useTheme();
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6">
      <div
        className={`p-3 rounded-2xl border mb-3 ${isDark ? "border-white/10 bg-white/[0.03]" : "border-slate-200 bg-slate-900/[0.02]"}`}
      >
        <Icon
          size={20}
          className={isDark ? "text-slate-500" : "text-slate-400"}
        />
      </div>
      <p
        className={`text-sm font-medium ${isDark ? "text-slate-300" : "text-slate-700"}`}
      >
        {title}
      </p>
      {message && (
        <p
          className={`text-xs mt-1 max-w-xs ${isDark ? "text-slate-500" : "text-slate-400"}`}
        >
          {message}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export default EmptyState;
