import useTheme from "@/common/hooks/useTheme";

export default function Divider({ label }: { label: string }) {
  const { isDark } = useTheme();
  return (
    <div className="flex items-center gap-3 my-5">
      <span
        className={`flex-1 h-px ${isDark ? "bg-white/10" : "bg-slate-200"}`}
      />
      {label && (
        <span
          className={`text-xs ${isDark ? "text-slate-500" : "text-slate-400"}`}
        >
          {label}
        </span>
      )}
      <span
        className={`flex-1 h-px ${isDark ? "bg-white/10" : "bg-slate-200"}`}
      />
    </div>
  );
}
