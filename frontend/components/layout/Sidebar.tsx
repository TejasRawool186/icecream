"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FolderOpen,
  BookOpen,
  Building2,
  Briefcase,
  Code2,
  Search,
  Map,
  Settings,
  Snowflake,
} from "lucide-react";
import { cn } from "@/lib/utils";

const nav = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Knowledge Sources",
    href: "/sources",
    icon: FolderOpen,
  },
  {
    label: "Learning Studio",
    href: "/learn",
    icon: BookOpen,
  },
  {
    label: "Organization",
    href: "/explore/organization",
    icon: Building2,
  },
  {
    label: "Project",
    href: "/explore/project",
    icon: Briefcase,
  },
  {
    label: "Technical",
    href: "/explore/technical",
    icon: Code2,
  },
  {
    label: "Setup Guide",
    href: "/explore/setup",
    icon: Settings,
  },
  {
    label: "Knowledge Search",
    href: "/explore/search",
    icon: Search,
  },
  {
    label: "My Journey",
    href: "/journey",
    icon: Map,
  },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 h-screen w-60 bg-surface-panel border-r border-border-ice flex flex-col z-20">
      {/* Logo */}
      <div className="flex items-center gap-2 px-5 py-5 border-b border-border-ice">
        <Snowflake className="w-6 h-6 text-arctic" aria-hidden="true" />
        <span className="font-heading font-bold text-xl text-arctic tracking-tight">
          ICECREAM
        </span>
      </div>

      {/* Nav links */}
      <nav className="flex-1 overflow-y-auto py-4 px-3" aria-label="Main navigation">
        <ul className="space-y-0.5">
          {nav.map(({ label, href, icon: Icon }) => {
            const isActive =
              pathname === href || pathname.startsWith(href + "/");
            return (
              <li key={href}>
                <Link
                  href={href}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-body font-medium transition-all duration-150",
                    isActive
                      ? "bg-sky/30 text-arctic font-semibold"
                      : "text-text-secondary hover:bg-ice/50 hover:text-arctic"
                  )}
                  aria-current={isActive ? "page" : undefined}
                >
                  <Icon
                    className={cn(
                      "w-4 h-4 shrink-0",
                      isActive ? "text-arctic" : "text-text-muted"
                    )}
                    aria-hidden="true"
                  />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Bottom branding */}
      <div className="px-5 py-4 border-t border-border-ice">
        <p className="text-xs text-text-muted font-body">
          ICECREAM · Winter Hacks 2026
        </p>
      </div>
    </aside>
  );
}
