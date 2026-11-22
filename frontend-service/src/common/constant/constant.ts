import {
  BarChart3,
  FileText,
  ImageIcon,
  LayoutDashboard,
  PenLine,
  Users,
} from "lucide-react";

export const statusToneMap = { Draft: "amber", Published: "emerald" };
export const chartData = [
  { month: "Jan", revenue: 18200, target: 16000 },
  { month: "Feb", revenue: 21100, target: 18000 },
  { month: "Mar", revenue: 19800, target: 20000 },
  { month: "Apr", revenue: 24600, target: 21000 },
  { month: "May", revenue: 27300, target: 23000 },
  { month: "Jun", revenue: 25900, target: 25000 },
  { month: "Jul", revenue: 31200, target: 27000 },
];

export const signupsData = [
  { month: "Jan", revenue: 312, target: 280 },
  { month: "Feb", revenue: 398, target: 320 },
  { month: "Mar", revenue: 356, target: 350 },
  { month: "Apr", revenue: 441, target: 380 },
  { month: "May", revenue: 487, target: 420 },
  { month: "Jun", revenue: 452, target: 450 },
  { month: "Jul", revenue: 528, target: 480 },
];

export const initialUsers = [
  {
    id: 1,
    name: "Amara Okafor",
    email: "amara@northwind.co",
    role: "Admin",
    status: "Active",
    revenue: 4820,
  },
  {
    id: 2,
    name: "Liam Chen",
    email: "liam.chen@vertex.io",
    role: "Editor",
    status: "Active",
    revenue: 3120,
  },
  {
    id: 3,
    name: "Sofia Rossi",
    email: "s.rossi@lumen.app",
    role: "Viewer",
    status: "Invited",
    revenue: 0,
  },
  {
    id: 4,
    name: "Kenji Watanabe",
    email: "kenji@orbitlabs.com",
    role: "Editor",
    status: "Active",
    revenue: 2760,
  },
  {
    id: 5,
    name: "Priya Nair",
    email: "priya.n@fable.dev",
    role: "Admin",
    status: "Suspended",
    revenue: 5310,
  },
  {
    id: 6,
    name: "Diego Fernandez",
    email: "diego@haloworks.io",
    role: "Viewer",
    status: "Active",
    revenue: 980,
  },
];

export const statusStyleDark = {
  Active: "bg-emerald-500/15 text-emerald-300 border-emerald-500/20",
  Invited: "bg-amber-500/15 text-amber-300 border-amber-500/20",
  Suspended: "bg-rose-500/15 text-rose-300 border-rose-500/20",
};
export const statusStyleLight = {
  Active: "bg-emerald-50 text-emerald-600 border-emerald-200",
  Invited: "bg-amber-50 text-amber-600 border-amber-200",
  Suspended: "bg-rose-50 text-rose-600 border-rose-200",
};

export const navItems = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Analytics", icon: BarChart3 },
  { label: "Customers", icon: Users },
  { label: "Content", icon: PenLine },
  { label: "Invoices", icon: FileText },
  { label: "Media", icon: ImageIcon },
];

/* ------------------------------------------------------------------ */
/* CSV export helper                                                   */
/* ------------------------------------------------------------------ */

export const INITIAL_ACCOUNTS = [
  {
    id: "acc-1",
    name: "Jordan Blake",
    email: "jordan@nimbus.app",
    workspace: "Nimbus Studio",
    gradient: "from-amber-400 to-rose-400",
  },
  {
    id: "acc-2",
    name: "Jordan Blake",
    email: "jordan@northwind.co",
    workspace: "Northwind Labs",
    gradient: "from-violet-500 to-indigo-500",
  },
  {
    id: "acc-3",
    name: "Jordan Blake",
    email: "jordan.personal@gmail.com",
    workspace: "Personal",
    gradient: "from-cyan-400 to-sky-500",
  },
];

/* ------------------------------------------------------------------ */
/* Stat Card                                                           */
/* ------------------------------------------------------------------ */
/* ------------------------------------------------------------------ */
/* Sparkline — tiny inline trend chart                                 */
/* ------------------------------------------------------------------ */
