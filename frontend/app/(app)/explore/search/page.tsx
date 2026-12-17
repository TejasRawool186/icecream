"use client";

import { useState, useEffect } from "react";
import { useApp } from "@/lib/context";
import { SearchBar } from "@/components/knowledge/SearchBar";
import { SearchResults } from "@/components/knowledge/SearchResults";
import { EntityGrid } from "@/components/knowledge/EntityGrid";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { knowledge, SearchResponse, KnowledgeEntity, ApiError } from "@/lib/api";

export default function KnowledgeSearchPage() {
  const { projectId, loading } = useApp();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResponse | null>(null);
  const [searching, setSearching] = useState(false);
  const [entities, setEntities] = useState<KnowledgeEntity[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);

  useEffect(() => {
    if (!projectId) return;
    knowledge
      .listEntities(projectId)
      .then(setEntities)
      .catch(() => {});
  }, [projectId]);

  const handleSearch = async (q: string) => {
    setQuery(q);
    if (!q || !projectId) {
      setResults(null);
      return;
    }
    setSearching(true);
    setSearchError(null);
    try {
      const res = await knowledge.search(projectId, q, 10);
      setResults(res);
    } catch (err) {
      setSearchError(err instanceof ApiError ? err.detail : "Search failed.");
    } finally {
      setSearching(false);
    }
  };

  if (loading || !projectId) {
    return (
      <div className="max-w-4xl mx-auto space-y-4">
        {[1, 2].map((i) => (
          <div key={i} className="h-24 rounded-lg bg-ice/40 animate-pulse" aria-hidden="true" />
        ))}
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="font-heading font-bold text-3xl text-text-primary">
          Knowledge Search
        </h1>
        <p className="text-text-secondary mt-1">
          Search across all your project sources.
        </p>
      </div>

      <SearchBar onSearch={handleSearch} loading={searching} />

      {searchError && (
        <p role="alert" className="text-sm text-berry">
          <span aria-hidden="true">⚠</span> {searchError}
        </p>
      )}

      {query ? (
        <SearchResults response={results} query={query} loading={searching} />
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
