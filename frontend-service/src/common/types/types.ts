/* eslint-disable @typescript-eslint/no-explicit-any */
import type { LucideIcon } from "lucide-react";
import type { ComponentType, Context, LazyExoticComponent } from "react";
export type NavItem = {
  name: string;
  route: string;
  premissions?: Array<string>;
  icon: LucideIcon | string;
  childrens?: Array<NavItem>;
  guard?: string;
};

export type RouteType = {
  name: string;
  path: string;
  exact?: boolean;
  middlwarers?: ComponentType<any>[];
  element: ComponentType<any> | LazyExoticComponent<ComponentType<any>>;
  children?: RouteType[];
  index?: boolean;
  guard?: string;
};

// export type RouteType = {
//   name: string;
//   path: string;
//   exact?: boolean;
//   element: ReactElement;
//   middlwarers?: ComponentType<any>[];
//   children?: RouteType[];
//   index?: boolean;
// };

export type Tone = "amber" | "emerald" | "neutral" | "violet" | "rose" | "cyan";
