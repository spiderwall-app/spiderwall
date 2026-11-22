import { NavLink, useLocation, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import type { RootState } from "@/store/store";

type Tab = { label: string; to: string; admin?: boolean };
type Section = { name: string; tabs: Tab[]; details?: string[] };

function within(path: string, route: string) {
  return path === route || path.startsWith(route + "/");
}

export function getSection(path: string, domainId?: string) {
  const domain = `/domains/${domainId}`;
  const sections: Section[] = domainId
    ? [
        {
          name: "Security Events",
          tabs: [
            { label: "Request logs", to: domain + "/logs" },
            { label: "Challenges", to: domain + "/challenges" },
            { label: "Incidents", to: domain + "/incidents" },
            {
              label: "Rate limit violations",
              to: domain + "/rate-limit-violations",
            },
          ],
        },
        {
          name: "Client IPs",
          tabs: [
            { label: "IP rules", to: domain + "/ip-addresses" },
            { label: "Temporary bans", to: domain + "/temporary-bans" },
            { label: "Reputation", to: domain + "/ip-reputation" },
          ],
          details: [domain + "/geo-ips"],
        },
      ]
    : [
        {
          name: "Security Events",
          tabs: [
            { label: "Alerts", to: "/alerts" },
            { label: "Incidents", to: "/incidents" },
            { label: "Notifications", to: "/notifications" },
          ],
        },
        {
          name: "Client IPs",
          tabs: [
            { label: "Reputation", to: "/ip-reputation" },
            {
              label: "Threat intelligence",
              to: "/threat-intelligence",
              admin: true,
            },
          ],
          details: ["/geo-ips"],
        },
        {
          name: "Advanced rules",
          tabs: [
            { label: "Shared rule groups", to: "/rule-groups", admin: true },
            { label: "Shared rules", to: "/rules", admin: true },
          ],
        },
      ];
  return sections.find(
    ({ tabs, details }) =>
      tabs.some(({ to }) => within(path, to)) ||
      details?.some((route) => within(path, route)),
  );
}

export default function SectionTabs() {
  const { domainId } = useParams();
  const { pathname } = useLocation();
  const role = useSelector((state: RootState) => state.user.user.role);
  const section = getSection(pathname, domainId);
  if (!section) return null;
  return (
    <nav
      aria-label={section.name}
      className="flex flex-wrap gap-2 border-b border-(--line) pb-3"
    >
      {section.tabs
        .filter((tab) => !tab.admin || role === "ADMIN")
        .map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            className={({ isActive }) =>
              `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-(--active) text-(--accent)"
                  : "text-(--muted) hover:bg-(--active) hover:text-(--accent)"
              }`
            }
          >
            {tab.label}
          </NavLink>
        ))}
    </nav>
  );
}
