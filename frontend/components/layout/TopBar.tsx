"use client";

import { Bell } from "lucide-react";
import { UserButton, useUser } from "@clerk/nextjs";

interface TopBarProps {
  orgName?: string;
}

export function TopBar({ orgName }: TopBarProps) {
  const { user } = useUser();

  return (
    <header className="fixed top-0 left-60 right-0 h-14 bg-surface-panel border-b border-border-ice flex items-center justify-between px-6 z-10">
      {/* Org context */}
      <div className="text-sm font-body text-text-secondary">
        {orgName && (
          <span className="font-semibold text-arctic">{orgName}</span>
        )}
      </div>

      {/* Right: notifications + Clerk UserButton */}
      <div className="flex items-center gap-3">
        <button
          className="relative p-2 rounded-md text-text-muted hover:text-arctic hover:bg-ice/50 transition-colors"
          aria-label="Notifications"
        >
          <Bell className="w-4 h-4" aria-hidden="true" />
        </button>

        {/* Clerk's built-in UserButton handles profile + sign out */}
        <UserButton
          appearance={{
            elements: {
              avatarBox: "w-8 h-8",
              userButtonPopoverCard: "shadow-modal border border-border-ice",
            },
          }}
        />
      </div>
    </header>
  );
}
