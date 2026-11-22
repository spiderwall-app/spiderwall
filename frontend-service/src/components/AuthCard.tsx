import useTheme from "@/common/hooks/useTheme";
import type { ReactNode } from "react";
import Logo from "./Logo";

interface Props {
  children: ReactNode;
  width?: string;
}

export default function AuthCard({ children, width = "max-w-md" }: Props) {
  const { isDark } = useTheme();
  return (
    <div
      className={`w-full ${width} rounded-3xl border backdrop-blur-2xl shadow-2xl p-7 sm:p-9 animate-[cardIn_0.35s_cubic-bezier(0.16,1,0.3,1)] ${
        isDark
          ? "border-white/10 bg-white/[0.04] shadow-black/40"
          : "border-slate-200 bg-white/85 shadow-slate-300/40"
      }`}
    >
      <div className="mb-6 flex justify-center">
        <Logo />
      </div>
      {children}
    </div>
  );
}
