"use client";

import { useState } from "react";
import { useApp } from "@/lib/context";
import { UploadZone } from "@/components/sources/UploadZone";
import { UrlForm } from "@/components/sources/UrlForm";
import { GithubForm } from "@/components/sources/GithubForm";
import { SourceList } from "@/components/sources/SourceList";
import {
  ContentCard,
  LoadingState,
  PageContainer,
  PageHeader,
} from "@/components/dashboard/DashboardUI";

export default function SourcesPage() {
  const { projectId, loading } = useApp();
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [activeTab, setActiveTab] = useState<"upload" | "url" | "github">("upload");

  const refresh = () => setRefreshTrigger((n) => n + 1);

  const tabs: { id: "upload" | "url" | "github"; label: string }[] = [
    { id: "upload", label: "Upload Files" },
    { id: "url", label: "Website URL" },
    { id: "github", label: "GitHub Repo" },
  ];

  if (loading || !projectId) {
    return <LoadingState rows={2} />;
  }

  return (
    <PageContainer className="max-w-4xl">
      <PageHeader
        eyebrow="Knowledge Pipeline"
        title="Knowledge Sources"
        description="Add documents, websites, and GitHub repositories to build your project knowledge base."
      />

      <ContentCard title="Add a Source" frosted>
        <div
          role="tablist"
          aria-label="Source type"
          className="inline-flex flex-wrap gap-1 mb-5 p-1 bg-[#EAF7FC] border border-[#DCE8F0]"
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={
                activeTab === tab.id
                  ? "px-4 py-1.5 bg-[#FFB84D] text-[#071B49] border border-[#071B49] font-heading font-bold text-sm"
                  : "px-4 py-1.5 text-[#64748B] font-heading font-medium text-sm hover:text-[#102343] transition-colors"
              }
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === "upload" && (
          <UploadZone projectId={projectId} onUploaded={refresh} />
        )}
        {activeTab === "url" && (
          <UrlForm projectId={projectId} onAdded={refresh} />
        )}
        {activeTab === "github" && (
          <GithubForm projectId={projectId} onAdded={refresh} />
        )}
      </ContentCard>

      <ContentCard title="Your Sources">
        <SourceList projectId={projectId} refreshTrigger={refreshTrigger} />
      </ContentCard>
    </PageContainer>
  );
}
