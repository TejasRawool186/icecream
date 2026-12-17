"use client";

import { useState } from "react";
import { AppProvider, useApp } from "@/lib/context";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";

function AppShell({ children }: { children: React.ReactNode }) {
  const { org, project, loading } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5FCFF] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="text-5xl animate-pulse" aria-hidden="true">
            ❄️
          </div>
          <p className="font-display font-semibold text-[#07194D]">
            Loading ICECREAM…
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5FCFF]">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <TopBar
        orgName={org?.name}
        projectName={project?.name}
        onMenuClick={() => setSidebarOpen(true)}
      />
      <main className="lg:ml-60 pt-14 min-h-screen">
        <div className="p-4 sm:p-6 lg:p-8">{children}</div>
      </main>
    </div>
  );
}

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AppProvider>
      <AppShell>{children}</AppShell>
    </AppProvider>
  );
}
