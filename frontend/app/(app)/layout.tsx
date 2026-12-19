"use client";

import { useState } from "react";
import { AppProvider, useApp } from "@/lib/context";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
import { WinterEffectsProvider } from "@/components/winter/WinterEffectsProvider";
import { ToastProvider } from "@/components/dashboard/DashboardUI";

function AppShell({ children }: { children: React.ReactNode }) {
  const { org, projectId, projectsList, setProjectId, loading } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#EAF7FC] flex items-center justify-center">
        <div className="text-center space-y-3">
          <img
            src="/icecream-logo.png"
            alt="ICYCREAM"
            className="mx-auto h-14 w-14 object-contain animate-pulse"
          />
          <p className="font-display font-semibold text-[#071B49]">
            Loading ICYCREAM…
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#EAF7FC]">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <TopBar
        orgName={org?.name}
        projectId={projectId}
        projectsList={projectsList}
        onSelectProject={setProjectId}
        onMenuClick={() => setSidebarOpen(true)}
      />
      <main className="lg:ml-60 pt-14 min-h-screen relative z-10">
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
      <WinterEffectsProvider>
        <ToastProvider>
          <AppShell>{children}</AppShell>
        </ToastProvider>
      </WinterEffectsProvider>
    </AppProvider>
  );
}
