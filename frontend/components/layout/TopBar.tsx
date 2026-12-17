"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, ChevronDown, LogOut, User } from "lucide-react";
import { getInitials } from "@/lib/utils";

interface TopBarProps {
  userName?: string;
  orgName?: string;
}

export function TopBar({ userName = "Learner", orgName }: TopBarProps) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("icecream_token");
    }
    window.location.href = "/auth/logout";
  };

  return (
    <header className="fixed top-0 left-60 right-0 h-14 bg-surface-panel border-b border-border-ice flex items-center justify-between px-6 z-10">
      {/* Org context */}
      <div className="text-sm font-body text-text-secondary">
        {orgName && (
          <span>
            <span className="font-semibold text-arctic">{orgName}</span>
          </span>
        )}
      </div>

      {/* Right: notifications + user */}
      <div className="flex items-center gap-3">
        <button
          className="relative p-2 rounded-md text-text-muted hover:text-arctic hover:bg-ice/50 transition-colors"
          aria-label="Notifications"
        >
          <Bell className="w-4 h-4" aria-hidden="true" />
        </button>

        {/* User menu */}
        <div className="relative">
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-md hover:bg-ice/50 transition-colors"
            aria-expanded={menuOpen}
            aria-haspopup="menu"
          >
            <div className="w-7 h-7 rounded-full bg-arctic text-snow flex items-center justify-center text-xs font-bold">
              {getInitials(userName)}
            </div>
            <span className="text-sm font-medium text-arctic hidden sm:block">
              {userName}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-text-muted" aria-hidden="true" />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-1 w-48 bg-surface-modal border border-border-ice rounded-lg shadow-modal py-1 z-50"
            >
              <button
                role="menuitem"
                className="flex items-center gap-2 w-full px-4 py-2 text-sm text-text-secondary hover:bg-ice/50 hover:text-arctic transition-colors"
                onClick={() => { setMenuOpen(false); router.push("/settings"); }}
              >
                <User className="w-4 h-4" aria-hidden="true" />
                Profile
              </button>
              <hr className="my-1 border-border-ice" />
              <button
                role="menuitem"
                className="flex items-center gap-2 w-full px-4 py-2 text-sm text-berry hover:bg-berry/10 transition-colors"
                onClick={handleLogout}
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
