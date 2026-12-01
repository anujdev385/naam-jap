import {
  BarChart3,
  BookOpen,
  CircleDot,
  Hand,
  History,
  House,
  Settings,
  Target,
  User,
  type LucideIcon,
} from "lucide-react";
import type { Dictionary } from "@/lib/i18n/en";

export type NavItem = {
  href: string;
  labelKey: keyof Dictionary["nav"];
  icon: LucideIcon;
};

// Mobile bottom bar: the five primary destinations from the spec.
export const MOBILE_NAV: NavItem[] = [
  { href: "/", labelKey: "home", icon: House },
  { href: "/jap", labelKey: "jap", icon: Hand },
  { href: "/history", labelKey: "history", icon: History },
  { href: "/mantras", labelKey: "mantras", icon: BookOpen },
  { href: "/profile", labelKey: "profile", icon: User },
];

// Desktop sidebar: every page in the product.
export const SIDEBAR_NAV: NavItem[] = [
  { href: "/", labelKey: "home", icon: House },
  { href: "/jap", labelKey: "jap", icon: Hand },
  { href: "/mala", labelKey: "mala", icon: CircleDot },
  { href: "/mantras", labelKey: "mantras", icon: BookOpen },
  { href: "/history", labelKey: "history", icon: History },
  { href: "/progress", labelKey: "progress", icon: BarChart3 },
  { href: "/goals", labelKey: "goals", icon: Target },
  { href: "/settings", labelKey: "settings", icon: Settings },
  { href: "/profile", labelKey: "profile", icon: User },
];

export function isActivePath(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
