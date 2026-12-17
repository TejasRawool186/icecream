"use client";

import { useState } from "react";
import { Globe } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { sources, ApiError } from "@/lib/api";

interface UrlFormProps {
  projectId: string;
  onAdded: () => void;
}

export function UrlForm({ projectId, onAdded }: UrlFormProps) {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!url.trim()) {
      setError("Please enter a URL.");
      return;
    }
    setLoading(true);
    try {
      await sources.addUrl({ project_id: projectId, url: url.trim() });
      setUrl("");
      onAdded();
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : "Failed to add URL.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="flex gap-2 items-end">
        <div className="flex-1">
          <Input
            label="Website URL"
            type="url"
            id="source-url"
            placeholder="https://docs.example.com"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            required
            error={error ?? undefined}
          />
        </div>
        <Button type="submit" loading={loading} className="shrink-0">
          <Globe className="w-4 h-4" aria-hidden="true" />
          Add URL
        </Button>
      </div>
    </form>
  );
}
