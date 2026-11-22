import useTheme from "@/common/hooks/useTheme";
import SlideOver from "./SlideOver";
import { Edit3, ShieldAlert, UserPlus, X } from "lucide-react";
import Avatar from "./Avatar";
import Badge from "./Badge";
import Timeline from "./Timeline";

interface Props {
  user: {
    id: number;
    name: string;
    email: string;
    role: string;
    status: string;
    revenue: number;
  } | null;
  open: boolean;
  onClose: () => void;
  onRemove: (id: number) => void;
}

function MemberDetailPanel({ user, open, onClose, onRemove }: Props) {
  const { isDark } = useTheme();
  return (
    <SlideOver open={open} onClose={onClose}>
      {user?.id && (
        <>
          <div
            className={`flex items-start justify-between px-6 pt-6 pb-4 border-b shrink-0 ${isDark ? "border-white/5" : "border-slate-200"}`}
          >
            <h3
              className={`text-lg font-semibold ${isDark ? "text-slate-100" : "text-slate-900"}`}
              style={{ fontFamily: "var(--font-display)" }}
            >
              Member profile
            </h3>
            <button
              onClick={onClose}
              className={`p-1 -mr-1 transition-colors ${isDark ? "text-slate-500 hover:text-white" : "text-slate-400 hover:text-slate-900"}`}
            >
              <X size={18} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
            <div className="flex items-center gap-3.5">
              <Avatar
                name={user.name}
                size={14}
                online={user.status === "Active"}
              />
              <div className="min-w-0">
                <p
                  className={`text-base font-semibold truncate ${isDark ? "text-slate-100" : "text-slate-900"}`}
                >
                  {user.name}
                </p>
                <p
                  className={`text-sm truncate ${isDark ? "text-slate-400" : "text-slate-500"}`}
                >
                  {user.email}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div
                className={`rounded-xl border p-3.5 ${isDark ? "border-white/10 bg-white/[0.03]" : "border-slate-200 bg-slate-900/[0.02]"}`}
              >
                <p
                  className={`text-[11px] uppercase tracking-wide font-medium ${isDark ? "text-slate-500" : "text-slate-400"}`}
                >
                  Role
                </p>
                <p
                  className={`text-sm font-medium mt-1 ${isDark ? "text-slate-200" : "text-slate-800"}`}
                >
                  {user.role}
                </p>
              </div>
              <div
                className={`rounded-xl border p-3.5 ${isDark ? "border-white/10 bg-white/[0.03]" : "border-slate-200 bg-slate-900/[0.02]"}`}
              >
                <p
                  className={`text-[11px] uppercase tracking-wide font-medium ${isDark ? "text-slate-500" : "text-slate-400"}`}
                >
                  Status
                </p>
                <div className="mt-1.5">
                  <Badge
                    tone={
                      user.status === "Active"
                        ? "emerald"
                        : user.status === "Invited"
                          ? "amber"
                          : "rose"
                    }
                    dot
                  >
                    {user.status}
                  </Badge>
                </div>
              </div>
              <div
                className={`col-span-2 rounded-xl border p-3.5 ${isDark ? "border-white/10 bg-white/[0.03]" : "border-slate-200 bg-slate-900/[0.02]"}`}
              >
                <p
                  className={`text-[11px] uppercase tracking-wide font-medium ${isDark ? "text-slate-500" : "text-slate-400"}`}
                >
                  Lifetime revenue
                </p>
                <p
                  className={`text-lg font-semibold mt-1 ${isDark ? "text-white" : "text-slate-900"}`}
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  {user.revenue > 0 ? `$${user.revenue.toLocaleString()}` : "—"}
                </p>
              </div>
            </div>
            <div>
              <h4
                className={`text-xs font-semibold uppercase tracking-wide mb-3 ${isDark ? "text-slate-500" : "text-slate-400"}`}
              >
                Activity
              </h4>
              <Timeline
                items={[
                  {
                    title: `${user.name.split(" ")[0]} joined the workspace`,
                    time: "3 months ago",
                    icon: UserPlus,
                    color: "text-cyan-400",
                  },
                  {
                    title: "Updated profile details",
                    time: "5 weeks ago",
                    icon: Edit3,
                    color: "text-violet-400",
                  },
                  {
                    title: `Status changed to ${user.status}`,
                    time: "2 days ago",
                    icon: ShieldAlert,
                    color:
                      user.status === "Active"
                        ? "text-emerald-400"
                        : "text-amber-400",
                  },
                ]}
              />
            </div>
          </div>
          <div
            className={`flex items-center gap-2 px-6 py-4 border-t shrink-0 ${isDark ? "border-white/5" : "border-slate-200"}`}
          >
            <button
              onClick={onClose}
              className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition-colors ${
                isDark
                  ? "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
                  : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              Close
            </button>
            <button
              onClick={() => onRemove(user.id)}
              className="flex-1 py-2.5 rounded-xl text-sm font-medium bg-(--brand-primary) hover:bg-(--brand-primary-hover) text-white transition-all"
            >
              Remove member
            </button>
          </div>
        </>
      )}
    </SlideOver>
  );
}

export default MemberDetailPanel;
