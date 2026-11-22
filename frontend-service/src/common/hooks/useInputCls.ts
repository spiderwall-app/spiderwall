import useTheme from "./useTheme";

export function useInputCls() {
  const { isDark } = useTheme();
  return isDark
    ? "bg-white/5 border-white/10 placeholder:text-slate-500 text-slate-200 focus:border-violet-400/40"
    : "bg-slate-900/[0.03] border-slate-200 placeholder:text-slate-400 text-slate-700 focus:border-violet-400/40";
}
