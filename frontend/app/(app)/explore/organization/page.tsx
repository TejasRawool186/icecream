"use client";

import { useEffect, useState } from "react";
import { useApp } from "@/lib/context";
import { explore, ApiError } from "@/lib/api";
import { ExploreShell } from "@/components/explore/ExploreShell";
import { EmptyExplore } from "@/components/explore/EmptyExplore";
import { EntityChip } from "@/components/explore/EntityChip";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function OrganizationPage() {
  const { projectId, loading: ctxLoading } = useApp();
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!projectId) return;
    explore
      .organization(projectId)
      .then(setData)
      .catch((e) => setError(e instanceof ApiError ? e.detail : "Failed to load."))
      .finally(() => setLoading(false));
  }, [projectId]);

  const roles = (data?.roles_found as Array<Record<string, unknown>>) ?? [];
  const domain = (data?.business_domain as string[]) ?? [];

  return (
    <ExploreShell
      title="Organization"
      description="Organization information extracted from your project sources."
      note={data?.note as string}
      loading={ctxLoading || loading}
    >
      {error && <p role="alert" className="text-berry text-sm">{error}</p>}
      {!loading && !error && (
        <div className="space-y-6">
          <Card variant="flat">
            <CardHeader>
              <CardTitle>{(data?.organization_name as string) ?? "Organization"}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {Boolean(data?.website) && (
                <p className="text-sm text-text-secondary">
                  Website:{" "}
                  <a href={String(data?.website)} target="_blank" rel="noopener noreferrer"
                    className="text-arctic underline-offset-2 hover:underline">
                    {String(data?.website)}
                  </a>
                </p>
              )}
              {Boolean(data?.description) && (
                <p className="text-sm text-text-secondary">{String(data?.description)}</p>
              )}
              <p className="text-sm text-text-muted">
                Sources analyzed: {(data?.source_count as number) ?? 0}
              </p>
            </CardContent>
          </Card>

          {domain.length > 0 && (
            <Card variant="flat">
              <CardHeader><CardTitle>Business Domain</CardTitle></CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {domain.map((d) => (
                    <span key={d} className="px-3 py-1 rounded-pill bg-ice text-arctic text-sm border border-border-ice font-body">
                      {d}
                    </span>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {roles.length > 0 && (
            <Card variant="flat">
              <CardHeader><CardTitle>Roles Found</CardTitle></CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {roles.map((r) => (
                    <EntityChip key={r.id as string} entity={r as never} />
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {domain.length === 0 && roles.length === 0 && (
            <EmptyExplore message="No organization info yet. Add documents describing your organization." />
          )}
        </div>
      )}
    </ExploreShell>
  );
}
