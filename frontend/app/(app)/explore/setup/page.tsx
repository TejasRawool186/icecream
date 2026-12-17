"use client";

import { useEffect, useState } from "react";
import { explore, SetupGuideData, ApiError } from "@/lib/api";
import { ExploreShell } from "@/components/explore/ExploreShell";
import { EmptyExplore } from "@/components/explore/EmptyExplore";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText } from "lucide-react";

const DEMO_PROJECT_ID = "demo-project-id";

export default function SetupGuidePage() {
  const [data, setData] = useState<SetupGuideData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    explore
      .setupGuide(DEMO_PROJECT_ID)
      .then(setData)
      .catch((e) => setError(e instanceof ApiError ? e.detail : "Failed to load."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <ExploreShell
      title="Developer Setup Guide"
      description="Installation, configuration, and startup instructions extracted from project documentation."
      note={data?.note}
      loading={loading}
    >
      {error && <p role="alert" className="text-berry text-sm">{error}</p>}

      {data && (
        <div className="space-y-6">
          {data.sections.length > 0 ? (
            data.sections.map((section) => (
              <Card key={section.heading} variant="flat">
                <CardHeader>
                  <CardTitle>{section.heading}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {section.chunks.map((chunk) => (
                    <div key={chunk.id}>
                      <p className="text-sm font-body text-text-primary leading-relaxed whitespace-pre-line">
                        {chunk.content}
                      </p>
                      {chunk.source_reference && (
                        <div className="flex items-center gap-1 mt-2">
                          <FileText className="w-3 h-3 text-text-muted" aria-hidden="true" />
                          <span className="text-xs font-mono text-text-muted">
                            {chunk.source_reference}
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            ))
          ) : (
            <EmptyExplore message="No setup instructions found. Add a README or getting-started documentation to populate this guide." />
          )}
        </div>
      )}
    </ExploreShell>
  );
}
