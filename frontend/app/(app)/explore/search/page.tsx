"use client";

import { useState } from "react";
import { SearchBar } from "@/components/knowledge/SearchBar";
import { SearchResults } from "@/components/knowledge/SearchResults";
import { EntityGrid } from "@/components/knowledge/EntityGrid";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { knowledge, SearchResponse, KnowledgeEntity, ApiError } from "@/lib/api";
import { useEffect } from "react";

// TODO Phase 3+: replace with real project context from auth store
const DEMO_PROJECT_ID = "demo-project-id";

export default function KnowledgeSearchPage() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResponse | null>(null);
  const [searching, setSearching] = useState(false);
  const [entities, setEntities] = useState<KnowledgeEntity[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Load entities on mount
  useEffect(() => {
    knowledge
      .listEntities(DEMO_PROJECT_ID)
      .then(setEntities)
      .catch(() => {/* silently ignore — no project context yet */});
  }, []);

  const handleSearch = async (q: string) => {
    setQuery(q);
    if (!q) {
      setResults(null);
      return;
    }
    setSearching(true);
    setSearchError(null);
    try {
      const res = await knowledge.search(DEMO_PROJECT_ID, q, 10);
      setResults(res);
    } catch (err) {
      setSearchError(
        err instanceof ApiError ? err.detail : "Search failed. Please try again."
      );
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="font-heading font-bold text-3xl text-text-primary">
          Knowledge Search
        </h1>
        <p className="text-text-secondary mt-1">
          Search across all your project sources — documents, websites, and
          repositories.
        </p>
      </div>

      {/* Search bar */}
      <SearchBar onSearch={handleSearch} loading={searching} />

      {/* Error */}
      {searchError && (
        <p role="alert" className="text-sm text-berry flex items-center gap-1">
          <span aria-hidden="true">⚠</span> {searchError}
        </p>
      )}

      {/* Results or entities */}
      {query ? (
        <SearchResults
          response={results}
          query={query}
          loading={searching}
        />
      ) : (
        <Card variant="flat">
          <CardHeader>
            <CardTitle>Discovered Technologies & Entities</CardTitle>
          </CardHeader>
          <CardContent>
            <EntityGrid entities={entities} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
