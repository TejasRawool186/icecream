"use client";

import { ChevronDown, Menu, Snowflake } from "lucide-react";
import { UserButton } from "@clerk/nextjs";
import type { Project } from "@/lib/api";
import { useWinterEffects } from "@/components/winter/WinterEffectsProvider";

interface TopBarProps {
  orgName?: string;
  projectId?: string;
  projectsList?: Project[];
  onSelectProject?: (id: string) => void;
  onMenuClick?: () => void;
}

export function TopBar({
  orgName,
  projectId,
  projectsList = [],
  onSelectProject,
  onMenuClick,
}: TopBarProps) {
  const { enabled, setEnabled, reducedMotion } = useWinterEffects();

  return (
    <header className="fixed top-0 left-0 lg:left-60 right-0 h-14 bg-white/90 backdrop-blur-md border-b border-[#DCE8F0] flex items-center justify-between gap-3 px-4 sm:px-6 z-20">
      <div className="flex items-center gap-3 min-w-0">
        {onMenuClick && (
          <button
            type="button"
            onClick={onMenuClick}
            aria-label="Open navigation menu"
            className="lg:hidden p-2 rounded-[4px] text-[#071B49] hover:bg-[#EAF7FC]"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        <div className="flex items-center gap-2 text-sm font-sans text-[#64748B] min-w-0">
          {orgName && (
            <span className="hidden sm:inline font-semibold text-[#102343] truncate max-w-[200px]">
              {orgName}
            </span>
          )}
          {orgName && projectsList.length > 0 && (
            <span className="hidden sm:inline text-[#55C7E8]" aria-hidden="true">
              /
            </span>
          )}
          {projectsList.length > 0 && (
            <div className="relative inline-flex items-center min-w-0">
              <select
                aria-label="Select active project"
                value={projectId || ""}
                onChange={(e) => onSelectProject?.(e.target.value)}
                className="appearance-none h-9 max-w-[210px] sm:max-w-[280px] pl-3 pr-8 rounded-[4px] border border-[#DCE8F0] bg-[#EAF7FC]/75 text-sm font-semibold text-[#102343] truncate cursor-pointer hover:border-[#071B49] focus:outline-none focus:ring-2 focus:ring-[#FFB84D]"
              >
                {projectsList.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-2.5 w-3.5 h-3.5 text-[#071B49]"
                aria-hidden="true"
              />
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        {!reducedMotion && (
          <button
            type="button"
            onClick={() => setEnabled(!enabled)}
            aria-pressed={enabled}
            title={enabled ? "Disable winter effects" : "Enable winter effects"}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold border transition-colors ${
              enabled
                ? "border-[#55C7E8] bg-[#EAF7FC] text-[#071B49]"
                : "border-[#DCE8F0] bg-white text-[#64748B] hover:text-[#102343]"
            }`}
          >
            <Snowflake className="w-3.5 h-3.5 text-[#55C7E8]" aria-hidden="true" />
            <span className="hidden sm:inline">Winter</span>
          </button>
        )}
        <UserButton
          appearance={{
            elements: {
              avatarBox: "w-8 h-8",
              userButtonPopoverCard: "shadow-modal border border-[#DCE8F0]",
            },
          }}
        />
      </div>
    </header>
  );
}
