import {
  Bell,
  BookOpenCheck,
  Gauge,
  Globe,
  KeyRound,
  LayoutDashboard,
  ListTree,
  Network,
  ScrollText,
  Server,
  Shield,
  ShieldAlert,
  User,
  Users,
} from "lucide-react";

import type { NavItem } from "./common/types/types";

const navs: Array<NavItem> = [
  {
    name: "Overview",
    route: "/",
    premissions: [],
    icon: LayoutDashboard,
    guard: "USER",
  },
  {
    name: "Overview",
    route: "/admin-dashboard",
    premissions: [],
    icon: LayoutDashboard,
    guard: "ADMIN",
  },

  {
    name: "Domains",
    route: "/domains",
    premissions: [],
    icon: Globe,
  },

  { name: "Security Events", route: "/alerts", icon: Bell },
  { name: "Client IPs", route: "/ip-reputation", icon: Network },
  {
    name: "Audits",
    route: "/audits",
    premissions: [],
    icon: ScrollText,
  },

  {
    name: "API Keys",
    route: "/api-keys",
    premissions: [],
    icon: KeyRound,
  },
  { name: "Advanced rules", route: "/rule-groups", icon: ListTree, guard: "ADMIN" },
  { name: "Models", route: "/models", icon: Server, guard: "ADMIN" },
  {
    name: "Users",
    route: "/users",
    premissions: [],
    icon: Users,
    guard: "ADMIN",
  },

  {
    name: "Admin",
    route: "/admins",
    premissions: [],
    icon: Shield,
    guard: "ADMIN",
  },

  {
    name: "Profile",
    route: "/profile",
    premissions: [],
    icon: User,
  },
];
const getDomainNav = (domainId: number): NavItem[] => [
  {
    name: "Dashboard",
    route: `/domains/${domainId}/dashboard`,
    premissions: [],
    icon: LayoutDashboard,
  },

  { name: "Security rules", route: `/domains/${domainId}/security-rules`, icon: Shield },
  { name: "Origin settings", route: `/domains/edit/${domainId}`, icon: Server },
  {
    name: "Policies",
    route: `/domains/${domainId}/policies`,
    premissions: [],
    icon: BookOpenCheck,
  },

  { name: "Client IPs", route: `/domains/${domainId}/ip-addresses`, icon: Network },
  {
    name: "Rate Limit",
    route: `/domains/${domainId}/rate-limit`,
    premissions: [],
    icon: Gauge,
  },

  { name: "Security Events", route: `/domains/${domainId}/logs`, icon: ShieldAlert },

];

export { navs, getDomainNav };
