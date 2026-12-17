"use client";

import { useEffect, useState, useCallback } from "react";
import {
  RefreshCw,
  Trash2,
  FileText,
  Globe,
  Github,
  AlertCircle,
  RotateCcw,
} from "lucide-react";
import { sources as sourcesApi, Source, ApiError } from "@/lib/api";
import { StatusBadge } from "./StatusBadge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { timeAgo } from "@/lib/utils";

interface SourceListProps {
  projectId: string;
  refreshTrigger: number;
}

const PIPELINE_STEPS = [
  "validating",
  "extracting",
  "preprocessing",
  "chunking",
  "embedding",
  "indexing",
  "completed",
];

const typeIcons: Record<Source["source_type"], React.ReactNode> = {
  pdf: <FileText className="w-4 h-4 text-berry" aria-hidden="true" />,
  docx: <FileText className="w-4 h-4 text-[#07194D]" aria-hidden="true" />,
  markdown: <FileText className="w-4 h-4 text-[#36D8C4]" aria-hidden="true" />,
  txt: <FileText className="w-4 h-4 text-[#4A6A9B]" aria-hidden="true" />,
  url: <Globe className="w-4 h-4 text-[#64C8EF]" aria-hidden="true" />,
  github: <Github className="w-4 h-4 text-[#07194D]" aria-hidden="true" />,
};

export function SourceList({ projectId, refreshTrigger }: SourceListProps) {
  const [sourceList, setSourceList] = useState<Source[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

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

  // Poll every 2s while any source is pending or processing; stop on terminal state
  useEffect(() => {
    const hasInProgress = sourceList.some(
      (s) => s.status === "pending" || s.status === "processing"
    );
    if (!hasInProgress) return;
    const interval = setInterval(load, 2000);
    return () => clearInterval(interval);
  }, [sourceList, load]);

  const handleRetry = async (sourceId: string) => {
    setActionError(null);
    try {
      await sourcesApi.retry(sourceId);
      load();
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.detail : "Failed to retry ingestion."
      );
    }
  };

  const handleReprocess = async (sourceId: string) => {
    setActionError(null);
    try {
      await sourcesApi.reprocess(sourceId);
      load();
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.detail : "Failed to reprocess source."
      );
    }
  };

  const handleDelete = async (sourceId: string, sourceName: string) => {
    if (!confirm(`Delete "${sourceName}" and all its extracted knowledge?`)) {
      return;
    }
    setActionError(null);
    try {
      await sourcesApi.delete(sourceId);
      load();
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.detail : "Failed to delete source."
      );
    }
  };

  if (loading) {
    return (
      <div className="text-center py-8 text-[#4A6A9B] text-sm">
        Loading sources…
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="flex items-center gap-2 text-berry text-sm py-4"
      >
        <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
        {error}
      </div>
    );
  }

  if (sourceList.length === 0) {
    return (
      <div className="text-center py-14">
        <div className="text-5xl mb-3" aria-hidden="true">
          📄
        </div>
        <p className="font-display font-semibold text-[#07194D]">
          No sources yet
        </p>
        <p className="text-[#4A6A9B] text-sm mt-1">
          Upload a PDF, add a website URL, or connect a GitHub repository above.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {actionError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-berry/30 bg-berry/5 px-3 py-2 text-sm text-berry"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      )}

      <ul className="divide-y divide-[#153D8A]/10" aria-label="Knowledge sources">
        {sourceList.map((source) => {
          const isActive =
            source.status === "pending" || source.status === "processing";
          const currentStepIdx = PIPELINE_STEPS.indexOf(
            source.stage ?? "queued"
          );

          return (
            <li
              key={source.id}
              className="py-4 px-2 hover:bg-[#EDF7FC]/60 rounded-lg transition-colors space-y-2.5"
            >
              <div className="flex items-center gap-4">
                <div className="shrink-0" aria-hidden="true">
                  {typeIcons[source.source_type] ?? (
                    <FileText className="w-4 h-4" aria-hidden="true" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="font-sans font-semibold text-[#07194D] truncate text-sm">
                    {source.source_name}
                  </p>
                  <p className="text-xs text-[#4A6A9B] mt-0.5">
                    {source.source_type.toUpperCase()}
                    {typeof source.chunk_count === "number" &&
                    source.chunk_count > 0
                      ? ` · ${source.chunk_count} chunks`
                      : ""}
                    {" · "}Added {timeAgo(source.created_at)}
                  </p>
                </div>

                <StatusBadge
                  status={source.status}
                  stage={source.stage}
                  progressPct={source.progress_pct}
                />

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
                  {source.status === "done" && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleReprocess(source.id)}
                      aria-label={`Reprocess ${source.source_name}`}
                      title="Reprocess source"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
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
              </div>

              {isActive && (
                <div className="pl-8 space-y-1.5">
                  <Progress value={source.progress_pct ?? 5} />
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#153D8A]/80">
                    <span>
                      {source.stage_detail ?? "Processing document…"}
                    </span>
                    <div className="hidden sm:flex items-center gap-1.5 font-mono text-[10px]">
                      {PIPELINE_STEPS.map((step, idx) => (
                        <span
                          key={step}
                          className={
                            idx <= currentStepIdx
                              ? "text-[#07194D] font-semibold"
                              : "text-[#4A6A9B]/50"
                          }
                        >
                          {step}
                          {idx < PIPELINE_STEPS.length - 1 ? " →" : ""}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {source.error_message && (
                <p className="pl-8 text-xs text-berry break-words">
                  {source.error_message}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
