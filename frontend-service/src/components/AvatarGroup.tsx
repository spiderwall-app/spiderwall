import useTheme from "@/common/hooks/useTheme";
import Avatar from "./Avatar";

interface Props {
  people: Array<{
    name: string;
    gradient?: string;
    online: boolean;
  }>;

  size?: number;
  max?: number;
}

function AvatarGroup({ people, size = 8, max = 4 }: Props) {
  const { isDark } = useTheme();
  const visible = people.slice(0, max);
  const overflow = people.length - visible.length;
  return (
    <div className="flex items-center">
      {visible.map((p, i) => (
        <div
          key={p.name}
          style={{ marginLeft: i === 0 ? 0 : `-${size * 1.1}px` }}
        >
          <Avatar
            name={p.name}
            size={size}
            gradient={p.gradient}
            online={p.online}
            ring
          />
        </div>
      ))}
      {overflow > 0 && (
        <div
          style={{
            width: `${size * 4}px`,
            height: `${size * 4}px`,
            marginLeft: `-${size * 1.1}px`,
          }}
          className={`rounded-full border flex items-center justify-center font-semibold shrink-0 ${
            isDark
              ? "border-white/10 bg-slate-800 text-slate-300 ring-2 ring-slate-950"
              : "border-slate-200 bg-slate-100 text-slate-600 ring-2 ring-white"
          }`}
        >
          <span style={{ fontSize: `${Math.max(9, size * 1.1)}px` }}>
            +{overflow}
          </span>
        </div>
      )}
    </div>
  );
}

export default AvatarGroup;
