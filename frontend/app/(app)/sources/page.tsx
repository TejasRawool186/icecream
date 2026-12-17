"use client";

import { useState } from "react";
import { UploadZone } from "@/components/sources/UploadZone";
import { UrlForm } from "@/components/sources/UrlForm";
import { GithubForm } from "@/components/sources/GithubForm";
import { SourceList } from "@/components/sources/SourceList";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

// TODO Phase 3: replace with real project/org context from auth store
const DEMO_PROJECT_ID = "demo-project-id";

export default function SourcesPage() {
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [activeTab, setActiveTab] = useState<"upload" | "url" | "github">(
    "upload"
  );

  const refresh = () => setRefreshTrigger((n) => n + 1);

  const tabs: { id: "upload" | "url" | "github"; label: string }[] = [
    { id: "upload", label: "Upload Files" },
    { id: "url", label: "Website URL" },
    { id: "github", label: "GitHub Repo" },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Page header */}
      <div>
        <h1 className="font-heading font-bold text-3xl text-text-primary">
          Knowledge Sources
        </h1>
        <p className="text-text-secondary mt-1">
          Add documents, websites, and repositories to build your project
          knowledge base.
        </p>
      </div>

      {/* Add source card */}
      <Card variant="flat">
        <CardHeader>
          <CardTitle>Add a Source</CardTitle>

          {/* Tab switcher */}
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
            <UploadZone projectId={DEMO_PROJECT_ID} onUploaded={refresh} />
          )}
          {activeTab === "url" && (
            <UrlForm projectId={DEMO_PROJECT_ID} onAdded={refresh} />
          )}
          {activeTab === "github" && (
            <GithubForm projectId={DEMO_PROJECT_ID} onAdded={refresh} />
          )}
        </CardContent>
      </Card>

      {/* Source list */}
      <Card variant="flat">
        <CardHeader>
          <CardTitle>Your Sources</CardTitle>
        </CardHeader>
        <CardContent>
          <SourceList
            projectId={DEMO_PROJECT_ID}
            refreshTrigger={refreshTrigger}
          />
        </CardContent>
      </Card>
    </div>
  );
}
