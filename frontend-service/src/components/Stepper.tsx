import useTheme from "@/common/hooks/useTheme";
import { Check } from "lucide-react";
import React from "react";

interface Props {
  steps: Array<string>;
  current: number;
}

export default function Stepper({ steps, current }: Props) {
  const { isDark } = useTheme();
  return (
    <div className="flex items-center mb-7">
      {steps.map((s, i) => (
        <React.Fragment key={s}>
          <div className="flex flex-col items-center gap-1.5">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold border transition-colors ${
                i < current
                  ? "bg-(--brand-primary) hover:bg-(--brand-primary-hover) text-white border-transparent"
                  : i === current
                    ? "border-violet-400 text-violet-300"
                    : isDark
                      ? "border-white/10 text-slate-500"
                      : "border-slate-200 text-slate-400"
              }`}
            >
              {i < current ? <Check size={14} /> : i + 1}
            </div>
            <span
              className={`text-[10px] whitespace-nowrap ${i === current ? (isDark ? "text-slate-200" : "text-slate-700") : isDark ? "text-slate-500" : "text-slate-400"}`}
            >
              {s}
            </span>
          </div>
          {i < steps.length - 1 && (
            <div
              className={`flex-1 h-px mx-2 mb-4 transition-colors ${i < current ? "bg-violet-400" : isDark ? "bg-white/10" : "bg-slate-200"}`}
            />
          )}
        </React.Fragment>
      ))}
    </div>
  );
}
