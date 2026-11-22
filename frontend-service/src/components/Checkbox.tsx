import useTheme from "@/common/hooks/useTheme";
import { Check } from "lucide-react";
import type { ReactNode } from "react";

interface Props {
  children: ReactNode;
  checked: boolean;
  className?: string;
  onChange: (checked: boolean) => void;
}
export default function Checkbox({
  checked,
  onChange,
  children,
  className,
}: Props) {
  const { isDark } = useTheme();
  return (
    <label
      className={`flex items-start gap-2.5 cursor-pointer select-none ${className}`}
    >
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={`mt-0.5 w-4 h-4 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
          checked
            ? "bg-(--brand-primary) hover:bg-(--brand-primary-hover) border-transparent"
            : isDark
              ? "border-white/20"
              : "border-slate-300"
        }`}
      >
        {checked && <Check size={11} className="text-white" strokeWidth={3} />}
      </button>
      <span
        className={`text-xs leading-snug ${isDark ? "text-slate-400" : "text-slate-500"}`}
      >
        {children}
      </span>
    </label>
  );
}
