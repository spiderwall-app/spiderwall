import { mediaEndpoint } from "@/common/utils/helpers";
import useTheme from "@/common/hooks/useTheme";

interface Props {
  name: string;
  size: number;
  gradient?: string;
  online?: boolean;
  ring?: boolean;
  profile_image?: string;
}

function Avatar({
  name,
  size = 8,
  gradient = "from-violet-500/40 to-cyan-400/30",
  online = false,
  ring = false,
  profile_image = undefined,
}: Props) {
  const { isDark } = useTheme();
  const initials = name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <div
      className="relative shrink-0"
      style={{ width: `${size * 4}px`, height: `${size * 4}px` }}
    >
      <div
        style={{ width: `${size * 4}px`, height: `${size * 4}px` }}
        className={`rounded-full bg-linear-to-br ${gradient} border flex items-center justify-center font-semibold shrink-0 ${
          isDark
            ? "border-white/10 text-slate-200"
            : "border-slate-200 text-slate-600"
        } ${ring ? (isDark ? "ring-2 ring-slate-950" : "ring-2 ring-white") : ""}`}
      >
        {profile_image ? (
          <img
            src={mediaEndpoint(profile_image)}
            alt=""
            className="w-full h-full object-cover rounded-full object-top"
          />
        ) : (
          <span style={{ fontSize: `${Math.max(9, size * 1.1)}px` }}>
            {initials}
          </span>
        )}
      </div>
      {online && (
        <span
          className={`absolute bottom-0 right-0 rounded-full bg-emerald-400 ${isDark ? "ring-2 ring-slate-950" : "ring-2 ring-white"}`}
          style={{
            width: `${Math.max(7, size * 0.8)}px`,
            height: `${Math.max(7, size * 0.8)}px`,
          }}
        />
      )}
    </div>
  );
}

export default Avatar;
