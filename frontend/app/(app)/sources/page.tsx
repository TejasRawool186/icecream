"use client";

import { useState } from "react";
import { useApp } from "@/lib/context";
import { UploadZone } from "@/components/sources/UploadZone";
import { UrlForm } from "@/components/sources/UrlForm";
import { GithubForm } from "@/components/sources/GithubForm";
import { SourceList } from "@/components/sources/SourceList";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function SourcesPage() {
  const { projectId, loading } = useApp();
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [activeTab, setActiveTab] = useState<"upload" | "url" | "github">("upload");

  const refresh = () => setRefreshTrigger((n) => n + 1);

  const tabs: { id: "upload" | "url" | "github"; label: string }[] = [
    { id: "upload", label: "Upload Files" },
    { id: "url",    label: "Website URL" },
    { id: "github", label: "GitHub Repo" },
  ];

  if (loading || !projectId) {
    return (
      <div className="max-w-4xl mx-auto space-y-4">
        {[1, 2].map((i) => (
          <div key={i} className="h-24 rounded-lg bg-ice/40 animate-pulse" aria-hidden="true" />
        ))}
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="font-heading font-bold text-3xl text-text-primary">
          Knowledge Sources
        </h1>
        <p className="text-text-secondary mt-1">
          Add documents, websites, and repositories to build your project knowledge base.
        </p>
      </div>

      <Card variant="flat">
        <CardHeader>
          <CardTitle>Add a Source</CardTitle>
          <div
            role="tablist"
            aria-label="Source type"
            className="flex gap-1 mt-3 p-1 bg-ice/50 rounded-lg w-fit"
          >
            {tabs.map((tab) => (
              <button
                key={tab.id}
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={
                  activeTab === tab.id
                    ? "px-4 py-1.5 rounded-md bg-white text-arctic font-heading font-semibold text-sm shadow-card"
                    : "px-4 py-1.5 rounded-md text-text-secondary text-sm hover:text-arctic transition-colors"
                }
              >
                {tab.label}
              </button>
            ))}
          </div>
        </CardHeader>
        <CardContent>
          {activeTab === "upload" && (
            <UploadZone projectId={projectId} onUploaded={refresh} />
          )}
          {activeTab === "url" && (
            <UrlForm projectId={projectId} onAdded={refresh} />
          )}
          {activeTab === "github" && (
            <GithubForm projectId={projectId} onAdded={refresh} />
          )}
        </CardContent>
      </Card>

      <Card variant="flat">
        <CardHeader>
          <CardTitle>Your Sources</CardTitle>
        </CardHeader>
        <CardContent>
          <SourceList projectId={projectId} refreshTrigger={refreshTrigger} />
        </CardContent>
      </Card>
    </div>
  );
}
