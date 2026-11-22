import { Bell, Command, LogOut, Menu, Moon, Sun, User } from "lucide-react";
import { useEffect, useState } from "react";
import {
  Link,
  matchPath,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import { useSelector } from "react-redux";
import CommandPalette from "@/components/CommandPalette";
import useTheme from "@/common/hooks/useTheme";
import useLogout from "@/pages/auth/common/hook/useLogout";
import useDomain from "@/pages/domain/common/hooks/useDomain";
import type { RootState } from "@/store/store";
import { getDomainNav, navs } from "@/nav";
import routes from "@/routes";

function DomainLabel({ id }: { id: string }) {
  const { domain } = useDomain(id);
  return (
    <Link to={`/domains/${id}/dashboard`}>{domain?.name || "Domain"}</Link>
  );
}

export default function Header({
  onOpen,
  mobileOpen,
}: {
  onOpen: () => void;
  mobileOpen: boolean;
}) {
  const { isDark, toggleTheme } = useTheme();
  const { pathname } = useLocation();
  const { domainId } = useParams();
  const navigate = useNavigate();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const user = useSelector((state: RootState) => state.user.user);
  const { logout, isLoading } = useLogout();
  const title =
    routes.find((route) => matchPath({ path: route.path, end: true }, pathname))
      ?.name || "Workspace";
  const items = [
    ...(domainId ? getDomainNav(Number(domainId)) : []),
    ...navs,
  ].filter((item) => !item.guard || item.guard === user.role);
  const commands = items.flatMap(({ name, route, icon }) =>
    typeof icon === "string"
      ? []
      : [
          {
            group: "Navigation",
            label: name,
            icon,
            action: () => navigate(route),
          },
        ],
  );
  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  return (
    <header className="workspace-header">
      <button
        type="button"
        className="icon-button mobile-only"
        aria-label="Open navigation"
        aria-controls="workspace-navigation"
        aria-expanded={mobileOpen}
        onClick={onOpen}
      >
        <Menu size={20} />
      </button>
      <div className="workspace-location">
        {domainId && (
          <>
            <DomainLabel id={domainId} />
            <span aria-hidden="true">/</span>
          </>
        )}
        <span>{title}</span>
      </div>
      <div className="workspace-tools">
        <button
          type="button"
          className="icon-button"
          title="Quick navigation (Ctrl or Command + K)"
          aria-label="Quick navigation"
          onClick={() => setPaletteOpen(true)}
        >
          <Command size={18} />
        </button>
        <Link
          to={domainId ? `/domains/${domainId}/logs` : "/alerts"}
          className="icon-button"
          title="Security Events"
          aria-label="Security Events"
        >
          <Bell size={18} />
        </Link>
        <button
          type="button"
          className="icon-button"
          onClick={toggleTheme}
          aria-label={isDark ? "Use light theme" : "Use dark theme"}
        >
          {isDark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <Link
          to="/profile"
          className="icon-button"
          title={user.name || "Profile"}
          aria-label="Profile"
        >
          <User size={18} />
        </Link>
        <button
          type="button"
          className="icon-button"
          disabled={isLoading}
          onClick={() => logout()}
          title="Sign out"
          aria-label="Sign out"
        >
          <LogOut size={18} />
        </button>
      </div>
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        commands={commands}
      />
    </header>
  );
}
