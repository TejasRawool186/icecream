import { Badge } from "@/components/ui/badge";
import type { Source } from "@/lib/api";

const config: Record<
  Source["status"],
  {
    variant: "default" | "success" | "warning" | "error" | "info";
    label: string;
    icon: string;
  }
> = {
  pending:    { variant: "default", label: "Pending",    icon: "⏳" },
  processing: { variant: "info",    label: "Processing", icon: "⚙" },
  done:       { variant: "success", label: "Ready",      icon: "✓" },
  error:      { variant: "error",   label: "Error",      icon: "✕" },
};

export function StatusBadge({ status }: { status: Source["status"] }) {
  const { variant, label, icon } = config[status] ?? config.pending;
  return (
    <Badge variant={variant}>
      <span aria-hidden="true">{icon}</span>
      {label}
    </Badge>
  );
}
