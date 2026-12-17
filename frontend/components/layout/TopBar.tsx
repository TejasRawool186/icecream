"use client";

import { Menu } from "lucide-react";
import { UserButton } from "@clerk/nextjs";

interface TopBarProps {
  orgName?: string;
  projectName?: string;
  onMenuClick?: () => void;
}

export function TopBar({ orgName, projectName, onMenuClick }: TopBarProps) {
  return (
    <header className="fixed top-0 left-0 lg:left-60 right-0 h-14 bg-white/85 backdrop-blur-md border-b border-[#153D8A]/10 flex items-center justify-between px-4 sm:px-6 z-20">
      <div className="flex items-center gap-3 min-w-0">
        {onMenuClick && (
          <button
            type="button"
            onClick={onMenuClick}
            aria-label="Open navigation menu"
            className="lg:hidden p-2 rounded-lg text-[#07194D] hover:bg-[#EDF7FC]"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        <div className="flex items-center gap-2 text-sm font-sans text-[#153D8A] truncate">
          {orgName && (
            <span className="font-semibold text-[#07194D] truncate">
              {orgName}
            </span>
          )}
          {orgName && projectName && (
            <span className="text-[#64C8EF]" aria-hidden="true">
              /
            </span>
          )}
          {projectName && (
            <span className="text-[#153D8A]/80 truncate">{projectName}</span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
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
