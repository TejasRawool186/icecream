import { ExploreEntity } from "@/lib/api";
import { cn } from "@/lib/utils";

const TYPE_COLOR: Record<string, string> = {
  language:     "bg-mint/15 text-green-800 border-mint/30",
  framework:    "bg-sky/20 text-arctic border-sky/40",
  database:     "bg-orange/15 text-orange-900 border-orange/30",
  service:      "bg-purple/15 text-purple border-purple/30",
  tool:         "bg-ice text-arctic border-border-ice",
  technology:   "bg-sky/15 text-arctic border-sky/30",
  api:          "bg-berry/10 text-berry border-berry/20",
  role:         "bg-ice text-arctic border-border-ice",
  component:    "bg-ice text-arctic border-border-ice",
  other:        "bg-ice text-text-secondary border-border-ice",
};

interface EntityChipProps {
  entity: ExploreEntity;
  size?: "sm" | "md";
}

export function EntityChip({ entity, size = "md" }: EntityChipProps) {
  const color = TYPE_COLOR[entity.entity_type] ?? TYPE_COLOR.other;
  return (
    <div
      title={entity.source_reference ?? undefined}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border font-body font-medium",
        size === "sm" ? "px-2 py-1 text-xs" : "px-3 py-1.5 text-sm",
        color
      )}
    >
      {entity.name}
    </div>
  );
}
