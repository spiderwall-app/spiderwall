import useTheme from "@/common/hooks/useTheme";
import type { NavItem } from "@/common/types/types";
import { ChevronRight, type LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";

type Props = {
  item: NavItem;
  isActive: boolean;
  sidebarOpen: boolean;
  Icon: LucideIcon | string;
};

export default function ClosedSidebarMenu({
  item,
  isActive,
  sidebarOpen,
  Icon,
}: Props) {
  const { isDark } = useTheme();
  return (
    <div className="px-3 close__sidebar__menu ">
      <Link
        to={item.route}
        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all relative  ${
          isActive
            ? isDark
              ? "bg-gradient-to-r from-violet-500/20 to-cyan-400/10 text-white border border-violet-400/20"
              : "bg-gradient-to-r from-violet-100 to-cyan-50 text-violet-700 border border-violet-200"
            : isDark
              ? "text-slate-400 hover:bg-white/5 hover:text-slate-200"
              : "text-slate-500 hover:bg-slate-900/[0.04] hover:text-slate-800"
        } ${!sidebarOpen && "lg:justify-center"}`}
      >
        <Icon size={18} className="shrink-0" />
        <div
          className={`absolute left-13  z-10  px-3 py-3  rounded-lg! border  overflow-hidden group transition-colors text-[14px] font-medium whitespace-nowrap close__sidebar__menu-item  ${
            isDark
              ? "border-white/10 bg-white/[0.03] hover:border-white/20"
              : "border-slate-200 bg-white/70 hover:border-slate-300"
          }`}
        >
          <span className=" block border-b  mb-2 pb-2">{item.name}</span>
          {item.childrens?.map((ch, index) => (
            <div className="flex items-center gap-1 my-3 close_sidebar__menu__link ">
              <ChevronRight size={16} />
              <Link key={index} to={ch.route}>
                {ch.name}
              </Link>
            </div>
          ))}
        </div>
      </Link>
    </div>
  );
}
