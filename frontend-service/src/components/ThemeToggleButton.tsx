import useTheme from "@/common/hooks/useTheme";
import { Moon, Sun } from "lucide-react";

function ThemeToggleButton() {
  const { isDark, toggleTheme } = useTheme();
  return (
    <button
      onClick={toggleTheme}
      aria-label="Toggle theme"
      className={`fixed top-5 right-5 z-20 p-2.5 rounded-xl border transition-colors ${
        isDark
          ? "bg-white/5 border-white/10 hover:bg-white/10 text-amber-300"
          : "bg-white border-slate-200 hover:bg-slate-50 text-slate-500 shadow-sm"
      }`}
    >
      {isDark ? <Sun size={17} /> : <Moon size={17} />}
    </button>
  );
}

export default ThemeToggleButton;
