"use client";

import { useEffect, useState } from "react";
import { explore, ProjectOverview, ApiError } from "@/lib/api";
import { ExploreShell } from "@/components/explore/ExploreShell";
import { EmptyExplore } from "@/components/explore/EmptyExplore";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { FileText, Globe, Github } from "lucide-react";

const DEMO_PROJECT_ID = "demo-project-id";

const SOURCE_ICONS: Record<string, React.ReactNode> = {
  pdf:      <FileText className="w-4 h-4 text-berry" aria-hidden="true" />,
  docx:     <FileText className="w-4 h-4 text-arctic" aria-hidden="true" />,
  markdown: <FileText className="w-4 h-4 text-mint" aria-hidden="true" />,
  txt:      <FileText className="w-4 h-4 text-text-muted" aria-hidden="true" />,
  url:      <Globe className="w-4 h-4 text-sky" aria-hidden="true" />,
  github:   <Github className="w-4 h-4 text-arctic" aria-hidden="true" />,
};

export default function ProjectExplorePage() {
  const [data, setData] = useState<ProjectOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    explore
      .overview(DEMO_PROJECT_ID)
      .then(setData)
      .catch((e) => setError(e instanceof ApiError ? e.detail : "Failed to load."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <ExploreShell
      title="Project Explorer"
      description="Overview of your project's knowledge base and connected sources."
      loading={loading}
    >
      {error && <p role="alert" className="text-berry text-sm">{error}</p>}

      {data && (
        <div className="space-y-6">
          {/* Stats row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: "Sources", value: data.total_sources },
              { label: "Chunks", value: data.total_chunks },
              { label: "Entities", value: data.total_entities },
              { label: "Topics", value: data.total_topics },
            ].map(({ label, value }) => (
              <Card key={label} variant="flat">
                <CardContent className="pt-5">
                  <p className="text-sm text-text-secondary font-body">{label}</p>
                  <p className="text-3xl font-heading font-bold text-arctic mt-1">{value}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Processing progress */}
          <Card variant="flat">
            <CardHeader><CardTitle>Source Processing</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between text-sm text-text-secondary">
                  <span>{data.processed_sources} of {data.total_sources} sources processed</span>
                  <span className="font-semibold text-arctic">
                    {data.total_sources > 0
                      ? Math.round((data.processed_sources / data.total_sources) * 100)
                      : 0}%
                  </span>
                </div>
                <Progress
                  value={data.total_sources > 0
                    ? Math.round((data.processed_sources / data.total_sources) * 100)
                    : 0}
                />
              </div>
            </CardContent>
          </Card>

          {/* Sources list */}
          {data.sources.length > 0 ? (
            <Card variant="flat">
              <CardHeader><CardTitle>Connected Sources</CardTitle></CardHeader>
              <CardContent>
                <ul className="divide-y divide-border-ice" aria-label="Project sources">
                  {data.sources.map((src) => (
                    <li key={src.id} className="flex items-center gap-3 py-3">
                      <span aria-hidden="true">
                        {SOURCE_ICONS[src.source_type] ?? <FileText className="w-4 h-4" />}
                      </span>
                      <span className="flex-1 text-sm font-body text-text-primary truncate">
                        {src.source_name}
                      </span>
                      <Badge variant={src.status === "done" ? "success" : src.status === "error" ? "error" : "info"}>
                        {src.status}
                      </Badge>
                      <span className="text-xs text-text-muted font-mono shrink-0">
                        {src.chunk_count} chunks
                      </span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : (
            <EmptyExplore message="No sources connected yet. Upload documents or add URLs to get started." />
          )}
        </div>
      )}
    </ExploreShell>
  );
}
