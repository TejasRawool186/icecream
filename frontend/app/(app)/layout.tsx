"use client";

import { AppProvider, useApp } from "@/lib/context";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";

function AppShell({ children }: { children: React.ReactNode }) {
  const { user, org, loading } = useApp();

  if (loading) {
    return (
      <div className="min-h-screen bg-snow flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="text-5xl animate-pulse" aria-hidden="true">❄️</div>
          <p className="font-heading font-semibold text-arctic">Loading ICECREAM…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-snow">
      <Sidebar />
      <TopBar
        userName={user?.name ?? "Learner"}
        orgName={org?.name}
      />
      <main className="ml-60 pt-14 min-h-screen">
        <div className="p-6">{children}</div>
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
