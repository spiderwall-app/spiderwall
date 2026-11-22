import useTheme from "@/common/hooks/useTheme";
import type { ReactElement } from "react";

interface Props {
  label: string;
  hint?: string;
  children: ReactElement | ReactElement[] | string;
}

function Field({ label, hint, children }: Props) {
  const { isDark } = useTheme();
  return (
    <div>
      <label
        className={`text-xs text-start! font-medium mb-1.5 block ${isDark ? "text-slate-400!" : "text-slate-500!"}`}
      >
        {label}
      </label>
      {children}
      {hint && (
        <p
          className={`text-xs mt-1.5 ${isDark ? "text-slate-500!" : "text-slate-400!"}`}
        >
          {hint}
        </p>
      )}
    </div>
  );
}

export default Field;
