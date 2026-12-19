"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { useAuth } from "@clerk/nextjs";

const NAV_LINKS = [
  { href: "#problem", label: "Story" },
  { href: "#ingestion", label: "Pipeline" },
  { href: "#studio", label: "Studio" },
  { href: "#architecture", label: "Explore" },
];

export function TopNav() {
  const { isSignedIn } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-200 ${
        scrolled
          ? "bg-[#07194D]/92 border-b border-[#B8EDFF]/15 backdrop-blur-md"
          : "bg-gradient-to-b from-[#07194D]/80 to-transparent"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        <a
          href="#top"
          className="inline-flex items-center gap-2.5 font-iceberg text-xl tracking-[0.06em] text-[#F5FCFF] whitespace-nowrap shrink-0"
        >
          <img
            src="/icecream-logo.png"
            alt=""
            aria-hidden="true"
            className="h-8 w-8 object-contain select-none"
          />
          <span>ICECREAM</span>
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#B8EDFF]"
        >
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="whitespace-nowrap shrink-0 py-1 transition-colors duration-150 hover:text-[#F5FCFF]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          {!isSignedIn ? (
            <>
              <Link
                href="/sign-in"
                className="hidden sm:inline-flex px-3 py-2 text-sm font-semibold text-[#B8EDFF] hover:text-[#F5FCFF] transition-colors"
              >
                Sign In
              </Link>
              <Link
                href="/sign-up"
                className="whitespace-nowrap shrink-0 rounded-lg bg-[#FFB84E] px-4 py-2 text-sm font-semibold text-[#07194D] transition-colors duration-150 hover:bg-[#ffc773]"
              >
                Get Started
              </Link>
            </>
          ) : (
            <Link
              href="/dashboard"
              className="whitespace-nowrap shrink-0 rounded-lg bg-[#36D8C4] px-4 py-2 text-sm font-semibold text-[#07194D] transition-colors duration-150 hover:bg-[#5ae3d2]"
            >
              Open Workspace
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={
              mobileOpen ? "Close navigation menu" : "Open navigation menu"
            }
            aria-expanded={mobileOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#B8EDFF]/25 text-[#F5FCFF] md:hidden"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-[#B8EDFF]/15 bg-[#07194D]/98 px-6 py-4 md:hidden"
        >
          <ul className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-md px-3 py-2.5 text-base font-medium text-[#F5FCFF] hover:bg-[#153D8A]/60"
                >
                  {item.label}
                </a>
              </li>
            ))}
            <li className="pt-2 border-t border-[#B8EDFF]/15 mt-2">
              {!isSignedIn ? (
                <Link
                  href="/sign-in"
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-md px-3 py-2.5 text-base font-medium text-[#B8EDFF] hover:bg-[#153D8A]/60"
                >
                  Sign In
                </Link>
              ) : (
                <Link
                  href="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-md px-3 py-2.5 text-base font-semibold text-[#36D8C4] hover:bg-[#153D8A]/60"
                >
                  Open Workspace
                </Link>
              )}
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}

