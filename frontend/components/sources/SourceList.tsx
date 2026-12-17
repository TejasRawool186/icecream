"use client";

import { useEffect, useState, useCallback } from "react";
import {
  RefreshCw,
  Trash2,
  FileText,
  Globe,
  Github,
  AlertCircle,
} from "lucide-react";
import { sources as sourcesApi, Source, ApiError } from "@/lib/api";
import { StatusBadge } from "./StatusBadge";
import { Button } from "@/components/ui/button";
import { timeAgo } from "@/lib/utils";

interface SourceListProps {
  projectId: string;
  refreshTrigger: number;
}

const typeIcons: Record<Source["source_type"], React.ReactNode> = {
  pdf:      <FileText className="w-4 h-4 text-berry"     aria-hidden="true" />,
  docx:     <FileText className="w-4 h-4 text-arctic"    aria-hidden="true" />,
  markdown: <FileText className="w-4 h-4 text-mint"      aria-hidden="true" />,
  txt:      <FileText className="w-4 h-4 text-text-muted" aria-hidden="true" />,
  url:      <Globe    className="w-4 h-4 text-sky"       aria-hidden="true" />,
  github:   <Github   className="w-4 h-4 text-arctic"    aria-hidden="true" />,
};

export function SourceList({ projectId, refreshTrigger }: SourceListProps) {
  const [sourceList, setSourceList] = useState<Source[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await sourcesApi.list(projectId);
      setSourceList(data);
      setError(null);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.detail : "Failed to load sources."
      );
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    load();
  }, [load, refreshTrigger]);

  // Poll every 4s while any source is pending/processing
  useEffect(() => {
    const hasInProgress = sourceList.some(
      (s) => s.status === "pending" || s.status === "processing"
    );
    if (!hasInProgress) return;
    const interval = setInterval(load, 4000);
    return () => clearInterval(interval);
  }, [sourceList, load]);

  const handleRetry = async (sourceId: string) => {
    try {
      await sourcesApi.retry(sourceId);
      load();
    } catch {
      // silently ignore — status badge will show error state
    }
  };

  const handleDelete = async (sourceId: string, sourceName: string) => {
    if (
      !confirm(`Delete "${sourceName}" and all its extracted knowledge?`)
    )
      return;
    try {
      await sourcesApi.delete(sourceId);
      load();
    } catch {
      // silently ignore
    }
  };

  if (loading) {
    return (
      <div className="text-center py-8 text-text-secondary text-sm">
        Loading sources…
      </div>
    );
  }

  if (error) {
    return (
      <div role="alert" className="flex items-center gap-2 text-berry text-sm py-4">
        <AlertCircle className="w-4 h-4" aria-hidden="true" />
        {error}
      </div>
    );
  }

  if (sourceList.length === 0) {
    return (
      <div className="text-center py-16">
        <div className="text-5xl mb-3" aria-hidden="true">📄</div>
        <p className="font-heading font-semibold text-arctic">No sources yet</p>
        <p className="text-text-secondary text-sm mt-1">
          Upload a document, add a URL, or connect a GitHub repository above.
        </p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-border-ice" aria-label="Knowledge sources">
      {sourceList.map((source) => (
        <li
          key={source.id}
          className="flex items-center gap-4 py-3 px-1 hover:bg-ice/20 rounded-md transition-colors"
        >
          <div className="shrink-0" aria-hidden="true">
            {typeIcons[source.source_type] ?? (
              <FileText className="w-4 h-4" aria-hidden="true" />
            )}
          </div>

          <div className="flex-1 min-w-0">
            <p className="font-body font-medium text-text-primary truncate text-sm">
              {source.source_name}
            </p>
            <p className="text-xs text-text-muted mt-0.5">
              Added {timeAgo(source.created_at)}
            </p>
            {source.error_message && (
              <p className="text-xs text-berry mt-0.5 truncate">
                {source.error_message}
              </p>
            )}
          </div>

          <StatusBadge status={source.status} />

          <div className="flex items-center gap-1 shrink-0">
            {source.status === "error" && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleRetry(source.id)}
                aria-label={`Retry ingestion for ${source.source_name}`}
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleDelete(source.id, source.source_name)}
              aria-label={`Delete ${source.source_name}`}
              className="text-berry hover:bg-berry/10 hover:text-berry"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}
