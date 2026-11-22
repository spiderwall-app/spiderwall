import { useInputCls } from "@/common/hooks/useInputCls";
import useTheme from "@/common/hooks/useTheme";
import type { InputHTMLAttributes } from "react";

interface Props extends InputHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  row: number;
}

export default function Textarea({ label, row = 3, ...props }: Props) {
  const { isDark } = useTheme();
  const inputCls = useInputCls();
  const inputBase = `w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-400/40 transition-all ${inputCls}`;

  return (
    <div>
      {label && (
        <label
          className={`text-xs text-start font-medium mb-1.5 block ${isDark ? "text-slate-400" : "text-slate-500"}`}
        >
          {label}
        </label>
      )}
      <textarea
        {...props}
        placeholder="Tell your team a bit about yourself..."
        rows={row}
        className={`${inputBase} resize-none`}
      />
    </div>
  );
}
