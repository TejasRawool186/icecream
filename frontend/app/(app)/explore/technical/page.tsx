"use client";

import { useEffect, useState } from "react";
import { useApp } from "@/lib/context";
import { explore, TechStackData, ArchitectureData, ApiExplorerData, CodebaseData, ApiError } from "@/lib/api";
import { ExploreShell } from "@/components/explore/ExploreShell";
import { EmptyExplore } from "@/components/explore/EmptyExplore";
import { EntityChip } from "@/components/explore/EntityChip";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Code2, Layers, Globe, Github } from "lucide-react";

type ActiveTab = "stack" | "architecture" | "apis" | "codebase";

export default function TechnicalExplorePage() {
  const { projectId, loading: ctxLoading } = useApp();
  const [activeTab, setActiveTab] = useState<ActiveTab>("stack");
  const [techStack, setTechStack] = useState<TechStackData | null>(null);
  const [architecture, setArchitecture] = useState<ArchitectureData | null>(null);
  const [apiData, setApiData] = useState<ApiExplorerData | null>(null);
  const [codebase, setCodebase] = useState<CodebaseData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!projectId) return;
    Promise.all([
      explore.techStack(projectId),
      explore.architecture(projectId),
      explore.apiExplorer(projectId),
      explore.codebase(projectId),
    ])
      .then(([ts, arch, api, cb]) => { setTechStack(ts); setArchitecture(arch); setApiData(api); setCodebase(cb); })
      .catch((e) => setError(e instanceof ApiError ? e.detail : "Failed to load."))
      .finally(() => setLoading(false));
  }, [projectId]);

  const tabs = [
    { id: "stack" as ActiveTab,        label: "Tech Stack",   icon: <Layers className="w-4 h-4" /> },
    { id: "architecture" as ActiveTab, label: "Architecture", icon: <Code2 className="w-4 h-4" /> },
    { id: "apis" as ActiveTab,         label: "APIs",         icon: <Globe className="w-4 h-4" /> },
    { id: "codebase" as ActiveTab,     label: "Codebase",     icon: <Github className="w-4 h-4" /> },
  ];

  const currentNote = activeTab === "stack" ? techStack?.note : activeTab === "architecture" ? architecture?.note : activeTab === "apis" ? apiData?.note : codebase?.note;

  return (
    <ExploreShell
      title="Technical Explorer"
      description="Architecture, tech stack, APIs, and codebase from your project sources."
      note={currentNote}
      loading={ctxLoading || loading}
    >
      {error && <p role="alert" className="text-berry text-sm">{error}</p>}
      {!loading && !error && (
        <div className="space-y-6">
          <div role="tablist" className="flex gap-1 p-1 bg-ice/50 rounded-lg w-fit flex-wrap">
            {tabs.map((tab) => (
              <button key={tab.id} role="tab" aria-selected={activeTab === tab.id} onClick={() => setActiveTab(tab.id)}
                className={activeTab === tab.id
                  ? "flex items-center gap-1.5 px-4 py-1.5 rounded-md bg-white text-arctic font-heading font-semibold text-sm shadow-card"
                  : "flex items-center gap-1.5 px-4 py-1.5 rounded-md text-text-secondary text-sm hover:text-arctic transition-colors"}>
                {tab.icon}{tab.label}
              </button>
            ))}
          </div>

          {activeTab === "stack" && techStack && (
            <div className="space-y-4">
              {[
                { label: "Languages",    items: techStack.languages },
                { label: "Frameworks",   items: techStack.frameworks },
                { label: "Databases",    items: techStack.databases },
                { label: "Services",     items: techStack.services },
                { label: "Tools",        items: techStack.tools },
                { label: "Technologies", items: techStack.technologies },
              ].filter((s) => s.items.length > 0).map(({ label, items }) => (
                <Card key={label} variant="flat">
                  <CardHeader><CardTitle className="text-base">{label}</CardTitle></CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {items.map((e) => <EntityChip key={e.id} entity={e} />)}
                    </div>
                  </CardContent>
                </Card>
              ))}
              {techStack.languages.length === 0 && techStack.frameworks.length === 0 && (
                <EmptyExplore message="No technologies identified yet. Add technical documentation or source files." />
              )}
            </div>
          )}

          {activeTab === "architecture" && architecture && (
            <div className="space-y-4">
              {architecture.sections.length > 0 ? architecture.sections.map((section) => (
                <Card key={section.section} variant="flat">
                  <CardHeader><CardTitle className="text-base">{section.section}</CardTitle></CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {section.components.map((c) => (
                        <div key={c.name} title={c.source_reference ?? undefined}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-body bg-surface-card border border-border-ice text-arctic">
                          {c.name}
                          {c.is_inferred && <Badge variant="warning" className="text-xs ml-1">inferred</Badge>}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )) : <EmptyExplore message="No architecture components found. Add technical documentation." />}
            </div>
          )}

          {activeTab === "apis" && apiData && (
            <Card variant="flat">
              <CardHeader><CardTitle>API Endpoints ({apiData.total})</CardTitle></CardHeader>
              <CardContent>
                {apiData.endpoints.length > 0 ? (
                  <ul className="divide-y divide-border-ice">
                    {apiData.endpoints.map((ep, i) => (
                      <li key={i} className="flex items-center justify-between py-2.5 gap-4">
                        <code className="text-sm font-mono text-arctic bg-ice/40 px-2 py-0.5 rounded">{ep.endpoint}</code>
                        {ep.source_reference && (
                          <span className="text-xs text-text-muted font-mono truncate max-w-xs">{ep.source_reference.split("|")[0]}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : <EmptyExplore message="No API endpoints found." />}
              </CardContent>
            </Card>
          )}

          {activeTab === "codebase" && codebase && (
            <div className="space-y-4">
              {codebase.repository_sources.length > 0 ? codebase.repository_sources.map((repo) => (
                <Card key={repo.id} variant="flat">
                  <CardHeader>
                    <div className="flex items-center gap-2">
                      <Github className="w-5 h-5 text-arctic" aria-hidden="true" />
                      <CardTitle className="text-base">{repo.source_name}</CardTitle>
                      <Badge variant={repo.status === "done" ? "success" : "info"}>{repo.status}</Badge>
                    </div>
                  </CardHeader>
                  <CardContent><p className="text-sm text-text-muted">{repo.chunk_count} chunks extracted</p></CardContent>
                </Card>
              )) : <EmptyExplore message="No GitHub repositories connected. Add a GitHub source via Knowledge Sources." />}
            </div>
          )}
        </div>
      )}
    </ExploreShell>
  );
}
