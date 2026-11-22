import { getSection } from "@/layouts/SectionTabs";
import Logo from "@/components/Logo";
import { getDomainNav, navs } from "@/nav";
import { ArrowLeft, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { Link, NavLink, useLocation, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import type { RootState } from "@/store/store";

type Props = {
  mobileOpen: boolean;
  onClose: () => void;
  collapsed: boolean;
  onCollapse: () => void;
};

export default function SideBar({
  mobileOpen,
  onClose,
  collapsed,
  onCollapse,
}: Props) {
  const { domainId } = useParams();
  const { pathname } = useLocation();
  const section = getSection(pathname, domainId);
  const role = useSelector((state: RootState) => state.user.user.role);
  const items = (domainId ? getDomainNav(Number(domainId)) : navs).filter(
    (item) => !item.guard || item.guard === role,
  );
  return (
    <aside
      id="workspace-navigation"
      className={`workspace-sidebar ${mobileOpen ? "is-open" : ""}`}
      aria-label="Workspace sidebar"
    >
      <div className="workspace-brand-row">
        <Link
          to={role === "ADMIN" ? "/admin-dashboard" : "/"}
          onClick={onClose}
          aria-label="Spiderwall overview"
        >
          <Logo compact={collapsed && !mobileOpen} />
        </Link>
        <button
          type="button"
          aria-label="Close navigation"
          className="icon-button mobile-only"
          onClick={onClose}
        >
          <X size={18} />
        </button>
      </div>
      <nav
        className="workspace-nav"
        aria-label={domainId ? "Domain navigation" : "Workspace navigation"}
      >
        {domainId && (
          <Link
            className="workspace-link back-link"
            to="/domains"
            title="All domains"
            onClick={onClose}
          >
            <ArrowLeft size={17} />
            <span>All domains</span>
          </Link>
        )}
        <p className="workspace-nav-label">
          {domainId ? "Domain settings" : "Workspace"}
        </p>
        {items.map(({ name, route, icon: Icon }) => (
          <NavLink
            key={route}
            to={route}
            end={route === "/" || route === "/domains"}
            title={name}
            onClick={onClose}
            className={({ isActive }) =>
              `workspace-link ${isActive || section?.name === name ? "is-active" : ""}`
            }
          >
            {typeof Icon !== "string" && <Icon size={18} strokeWidth={1.8} />}
            <span>{name}</span>
          </NavLink>
        ))}
      </nav>
      <button
        className="workspace-link collapse-control"
        type="button"
        onClick={onCollapse}
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
        <span>Collapse sidebar</span>
      </button>
    </aside>
  );
}
