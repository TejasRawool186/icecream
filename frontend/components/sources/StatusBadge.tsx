import { Badge } from "@/components/ui/badge";
import type { Source } from "@/lib/api";

const STAGE_LABELS: Record<string, string> = {
  queued: "Queued",
  validating: "Validating",
  extracting: "Extracting",
  preprocessing: "Preprocessing",
  chunking: "Chunking",
  embedding: "Embedding",
  indexing: "Indexing",
  completed: "Completed",
  failed: "Failed",
};

const config: Record<
  Source["status"],
  {
    variant: "default" | "success" | "warning" | "error" | "info";
    label: string;
    icon: string;
  }
> = {
  pending: { variant: "default", label: "Queued", icon: "⏳" },
  processing: { variant: "info", label: "Processing", icon: "⚙" },
  done: { variant: "success", label: "Completed", icon: "✓" },
  error: { variant: "error", label: "Failed", icon: "✕" },
};

export function StatusBadge({
  status,
  stage,
  progressPct,
}: {
  status: Source["status"];
  stage?: string;
  progressPct?: number;
}) {
  const { variant, label, icon } = config[status] ?? config.pending;
  const stageLabel = stage ? STAGE_LABELS[stage] ?? stage : label;
  const display =
    status === "processing" && typeof progressPct === "number"
      ? `${stageLabel} · ${progressPct}%`
      : status === "pending"
      ? stageLabel
      : label;

  return (
    <Badge variant={variant}>
      <span aria-hidden="true">{icon}</span>
      {display}
    </Badge>
  );
}
