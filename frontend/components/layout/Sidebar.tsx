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
  SlidersHorizontal,
  Snowflake,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

const nav = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Knowledge Sources", href: "/sources", icon: FolderOpen },
  { label: "Learning Studio", href: "/learn", icon: BookOpen },
  { label: "Organization", href: "/explore/organization", icon: Building2 },
  { label: "Project", href: "/explore/project", icon: Briefcase },
  { label: "Technical", href: "/explore/technical", icon: Code2 },
  { label: "Setup Guide", href: "/explore/setup", icon: Settings },
  { label: "Knowledge Search", href: "/explore/search", icon: Search },
  { label: "My Journey", href: "/journey", icon: Map },
  { label: "Settings", href: "/settings", icon: SlidersHorizontal },
];

interface SidebarProps {
  open?: boolean;
  onClose?: () => void;
}

export function Sidebar({ open = false, onClose }: SidebarProps) {
  const pathname = usePathname();

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-[#07194D]/50 backdrop-blur-xs lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <aside
        className={cn(
          "fixed left-0 top-0 h-screen w-60 bg-[#07194D] text-[#F5FCFF] border-r border-[#B8EDFF]/15 flex flex-col z-40 transition-transform duration-200",
          open ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#B8EDFF]/15">
          <Link
            href="/"
            className="flex items-center gap-2 font-display font-extrabold text-lg text-[#F5FCFF] tracking-tight"
          >
            <Snowflake className="w-5 h-5 text-[#64C8EF]" aria-hidden="true" />
            <span>ICECREAM</span>
          </Link>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close navigation"
              className="lg:hidden p-1.5 rounded-md text-[#B8EDFF] hover:text-[#F5FCFF]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <nav
          className="flex-1 overflow-y-auto py-4 px-3"
          aria-label="Main navigation"
        >
          <ul className="space-y-1">
            {nav.map(({ label, href, icon: Icon }) => {
              const isActive =
                pathname === href || pathname.startsWith(href + "/");
              return (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={onClose}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-sans font-medium transition-all duration-150",
                      isActive
                        ? "bg-[#153D8A] text-[#F5FCFF] font-semibold shadow-sm border border-[#64C8EF]/25"
                        : "text-[#B8EDFF]/80 hover:bg-[#153D8A]/50 hover:text-[#F5FCFF]"
                    )}
                    aria-current={isActive ? "page" : undefined}
                  >
                    <Icon
                      className={cn(
                        "w-4 h-4 shrink-0",
                        isActive ? "text-[#36D8C4]" : "text-[#64C8EF]/80"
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

        <div className="px-5 py-4 border-t border-[#B8EDFF]/15">
          <p className="text-xs text-[#B8EDFF]/60 font-sans">
            ICECREAM · Winter Hacks 2026
          </p>
        </div>
      </aside>
    </>
  );
}
