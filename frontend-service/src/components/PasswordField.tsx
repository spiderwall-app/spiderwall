import { useInputCls } from "@/common/hooks/useInputCls";
import useTheme from "@/common/hooks/useTheme";
import {
  computeStrength,
  strengthColors,
  strengthLabels,
} from "@/common/utils/helpers";
import { Eye, EyeOff, Lock } from "lucide-react";
import { useState, type ReactNode } from "react";

interface Props extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string | ReactNode;
  value?: string;
  placeholder?: string;
  showStrength?: boolean;
}

export default function PasswordField({
  label = "Password",
  placeholder = "••••••••",
  showStrength = false,
  value,
  ...props
}: Props) {
  const { isDark } = useTheme();
  const inputCls = useInputCls();
  const [visible, setVisible] = useState(false);
  const strength = computeStrength(value as string);
  return (
    <div>
      <label
        className={`text-xs text-start font-medium mb-1.5 block ${isDark ? "text-slate-400" : "text-slate-500"}`}
      >
        {label}
      </label>
      <div className="relative">
        <Lock
          size={16}
          className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${isDark ? "text-slate-500" : "text-slate-400"}`}
        />
        <input
          type={visible ? "text" : "password"}
          placeholder={placeholder}
          className={`w-full pl-10 pr-10 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40 transition-all ${inputCls}`}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className={`absolute right-3.5 top-1/2 -translate-y-1/2 ${isDark ? "text-slate-500 hover:text-slate-300" : "text-slate-400 hover:text-slate-600"}`}
        >
          {visible ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
      {showStrength && value && (
        <div className="mt-2">
          <div className="flex gap-1">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className={`h-1 flex-1 rounded-full transition-colors ${i < strength ? strengthColors[strength] : isDark ? "bg-white/10" : "bg-slate-200"}`}
              />
            ))}
          </div>
          <p
            className={`text-[11px] mt-1 ${isDark ? "text-slate-500" : "text-slate-400"}`}
          >
            {strengthLabels[strength]}
          </p>
        </div>
      )}
    </div>
  );
}
