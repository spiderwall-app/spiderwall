import useTheme from "@/common/hooks/useTheme";
import type { ReactNode } from "react";

interface Props {
  icon: ReactNode;
  label: string;
  onClick: () => void;
  danger?: boolean;
}

function DropdownItem({ icon, label, onClick, danger }: Props) {
  const { isDark } = useTheme();
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-left transition-colors ${
        danger
          ? "text-rose-500 hover:bg-rose-500/10"
          : isDark
            ? "text-slate-300 hover:bg-white/5 hover:text-white"
            : "text-slate-600 hover:bg-slate-900/[0.04] hover:text-slate-900"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

export default DropdownItem;
