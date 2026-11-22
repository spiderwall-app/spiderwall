import useTheme from "@/common/hooks/useTheme";

function Skeleton({ className = "" }) {
  const { isDark } = useTheme();
  return (
    <div
      className={`relative overflow-hidden rounded-lg ${isDark ? "bg-white/[0.06]" : "bg-slate-900/[0.06]"} ${className}`}
    >
      <div
        className="absolute inset-0 -translate-x-full animate-[shimmer_1.6s_infinite]"
        style={{
          background: isDark
            ? "linear-gradient(90deg, transparent, rgba(255,255,255,0.08), transparent)"
            : "linear-gradient(90deg, transparent, rgba(15,23,42,0.06), transparent)",
        }}
      />
    </div>
  );
}

export default Skeleton;
