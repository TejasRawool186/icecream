import type { KnowledgeEntity } from "@/lib/api";
import { Badge } from "@/components/ui/badge";

const TYPE_COLORS: Record<string, "default" | "success" | "info" | "warning" | "error"> = {
  language:     "success",
  framework:    "info",
  database:     "warning",
  service:      "default",
  tool:         "default",
  technology:   "info",
  api:          "error",
  role:         "default",
  component:    "default",
  person:       "default",
  organization: "default",
  other:        "default",
};

interface EntityGridProps {
  entities: KnowledgeEntity[];
}

export function EntityGrid({ entities }: EntityGridProps) {
  if (entities.length === 0) {
    return (
      <div className="text-center py-10">
        <p className="text-text-secondary text-sm">
          No entities extracted yet. Add and process sources to discover technologies,
          tools, roles, and components.
        </p>
      </div>
    );
  }

  // Group by type
  const grouped = entities.reduce<Record<string, KnowledgeEntity[]>>(
    (acc, e) => {
      if (!acc[e.entity_type]) acc[e.entity_type] = [];
      acc[e.entity_type].push(e);
      return acc;
    },
    {}
  );

  const typeOrder = [
    "language", "framework", "database", "service",
    "tool", "technology", "api", "role",
    "component", "person", "organization", "other",
  ];

  return (
    <div className="space-y-6">
      {typeOrder
        .filter((t) => grouped[t]?.length > 0)
        .map((type) => (
          <section key={type}>
            <h3 className="font-heading font-semibold text-sm text-text-secondary uppercase tracking-wider mb-3">
              {type.replace(/_/g, " ")}
            </h3>
            <div className="flex flex-wrap gap-2">
              {grouped[type].map((entity) => (
                <div
                  key={entity.id}
                  title={entity.source_reference ?? undefined}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-card border border-border-ice text-sm font-body font-medium text-arctic hover:border-sky/50 transition-colors"
                >
                  <Badge variant={TYPE_COLORS[type] ?? "default"} className="text-xs">
                    {type.charAt(0).toUpperCase()}
                  </Badge>
                  {entity.name}
                </div>
              ))}
            </div>
          </section>
        ))}
    </div>
  );
}
