import { BookOpen, FileText } from "lucide-react";
import type { SearchResponse } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";

interface SearchResultsProps {
  response: SearchResponse | null;
  query: string;
  loading: boolean;
}

export function SearchResults({ response, query, loading }: SearchResultsProps) {
  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-28 rounded-lg bg-ice/40 animate-pulse"
            aria-hidden="true"
          />
        ))}
        <p className="sr-only" aria-live="polite">Searching…</p>
      </div>
    );
  }

  if (!response) return null;

  if (response.total === 0) {
    return (
      <div className="text-center py-16" aria-live="polite">
        <div className="text-5xl mb-3" aria-hidden="true">🔍</div>
        <p className="font-heading font-semibold text-arctic text-lg">
          No results for &ldquo;{response.query}&rdquo;
        </p>
        <p className="text-text-secondary text-sm mt-2">
          Try a different term or add more sources to your project.
        </p>
      </div>
    );
  }

  return (
    <div aria-live="polite">
      <p className="text-sm text-text-secondary mb-4">
        {response.total} result{response.total !== 1 ? "s" : ""} for{" "}
        <span className="font-semibold text-arctic">&ldquo;{response.query}&rdquo;</span>
      </p>

      <ul className="space-y-3" aria-label="Search results">
        {response.results.map((result, i) => (
          <li key={result.chunk_id}>
            <Card variant="flat" className="hover:border-sky/50 transition-colors">
              <CardContent className="py-4">
                {/* Heading / source */}
                <div className="flex items-start justify-between gap-4 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <BookOpen
                      className="w-4 h-4 text-sky shrink-0"
                      aria-hidden="true"
                    />
                    <span className="text-sm font-heading font-semibold text-arctic truncate">
                      {result.heading || "General"}
                    </span>
                  </div>
                  <span className="text-xs text-text-muted shrink-0 font-mono">
                    #{i + 1}
                  </span>
                </div>

                {/* Snippet with mark highlights */}
                <p
                  className="text-sm text-text-primary leading-relaxed"
                  dangerouslySetInnerHTML={{
                    __html: result.snippet
                      .replace(/<mark>/g, '<mark class="bg-sky/30 text-arctic font-medium rounded px-0.5">')
                  }}
                />

                {/* Source reference */}
                {result.source_reference && (
                  <div className="flex items-center gap-1 mt-3">
                    <FileText
                      className="w-3 h-3 text-text-muted"
                      aria-hidden="true"
                    />
                    <span className="text-xs text-text-muted font-mono">
                      {result.source_reference}
                    </span>
                  </div>
                )}
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
