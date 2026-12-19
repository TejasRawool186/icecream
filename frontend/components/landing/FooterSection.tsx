"use client";

import Link from "next/link";
import { WINTER_ASSETS } from "@/lib/winterAssets";

const NAV_COLUMNS = [
  {
    title: "Platform",
    links: [
      { href: "#problem", label: "Story" },
      { href: "#capabilities", label: "Capabilities" },
      { href: "#ingestion", label: "How It Works" },
      { href: "#studio", label: "Workspace" },
      { href: "#architecture", label: "Onboarding Trail" },
    ],
  },
  {
    title: "Application",
    links: [
      { href: "/dashboard", label: "Dashboard" },
      { href: "/sources", label: "Knowledge Sources" },
      { href: "/explore/search", label: "Hybrid Search" },
      { href: "/learn", label: "Learning Studio" },
      { href: "/journey", label: "My Journey" },
    ],
  },
];

export function FooterSection() {
  return (
    <footer
      aria-label="Site footer"
      className="relative overflow-hidden border-t border-[#B8EDFF]/15 bg-[#06133B] text-[#F5FCFF]"
    >
      {/* Subtle decorative winter snowflake & pine accents */}
      <img
        src={WINTER_ASSETS.story.snowflakes}
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        className="pointer-events-none absolute right-6 top-6 h-20 w-20 object-contain opacity-30 select-none"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-10 md:flex-row">
          <div className="max-w-xs">
            <a
              href="#top"
              className="inline-flex items-center gap-2.5 font-iceberg text-xl tracking-[0.06em] text-[#F5FCFF]"
            >
              <img
                src="/icecream-logo.png"
                alt=""
                aria-hidden="true"
                className="h-8 w-8 object-contain select-none"
              />
              <span>ICECREAM</span>
            </a>
            <p className="mt-3 text-sm leading-relaxed text-[#B8EDFF]/75">
              Interactive knowledge extraction and onboarding for product and
              engineering teams.
            </p>
          </div>

          <div className="flex flex-wrap gap-12 sm:gap-16">
            {NAV_COLUMNS.map((col) => (
              <div key={col.title}>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64C8EF]">
                  {col.title}
                </h3>
                <ul className="mt-3 space-y-2 text-sm text-[#B8EDFF]">
                  {col.links.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className="transition-colors hover:text-[#F5FCFF]"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#B8EDFF]/12 pt-6 text-xs text-[#B8EDFF]/65">
          <p>
            © {new Date().getFullYear()} ICECREAM · Built for Winter Hacks 2026
          </p>
          <a href="#top" className="hover:text-[#F5FCFF] transition-colors">
            Back to top ↑
          </a>
        </div>
      </div>
    </footer>
  );
}
