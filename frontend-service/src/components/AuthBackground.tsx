import useTheme from "@/common/hooks/useTheme";
import type { ReactNode } from "react";
import ThemeToggleButton from "./ThemeToggleButton";

interface Props {
  children: ReactNode;
}

export default function AuthBackground({ children }: Props) {
  const { isDark } = useTheme();
  return (
    <div
      className={`auth-background min-h-dvh w-full flex items-center justify-center p-4 sm:p-6 pt-16 ${isDark ? "is-dark text-slate-100" : "text-slate-800"}`}
    >
      <ThemeToggleButton />
      {children}
    </div>
  );
}
