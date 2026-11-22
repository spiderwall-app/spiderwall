import { useInputCls } from "@/common/hooks/useInputCls";
import useTheme from "@/common/hooks/useTheme";
import type { LucideIcon } from "lucide-react";
import type { InputHTMLAttributes, ReactNode } from "react";

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  icon?: LucideIcon;
  label?: string | ReactNode;
}

export default function TextField({ icon: Icon, label, ...props }: Props) {
  const { isDark } = useTheme();
  const inputCls = useInputCls();
  return (
    <div>
      {label && (
        <label
          className={`text-xs text-start font-medium mb-1.5 block ${isDark ? "text-slate-400" : "text-slate-500"}`}
        >
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <Icon
            size={16}
            className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${isDark ? "text-slate-500" : "text-slate-400"}`}
          />
        )}
        <input
          {...props}
          className={`w-full ${Icon ? "pl-10" : "pl-3.5"} pr-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40 transition-all ${inputCls}`}
        />
      </div>
    </div>
  );
}
