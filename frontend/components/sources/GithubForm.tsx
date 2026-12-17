"use client";

import { useState } from "react";
import { Github } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { sources, ApiError } from "@/lib/api";

interface GithubFormProps {
  projectId: string;
  onAdded: () => void;
}

export function GithubForm({ projectId, onAdded }: GithubFormProps) {
  const [repoUrl, setRepoUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!repoUrl.trim()) {
      setError("Please enter a GitHub repository URL.");
      return;
    }
    setLoading(true);
    try {
      await sources.addGithub({
        project_id: projectId,
        repo_url: repoUrl.trim(),
      });
      setRepoUrl("");
      onAdded();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.detail : "Failed to add repository."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="flex gap-2 items-end">
        <div className="flex-1">
          <Input
            label="GitHub Repository URL"
            type="url"
            id="github-repo"
            placeholder="https://github.com/owner/repo"
            value={repoUrl}
            onChange={(e) => setRepoUrl(e.target.value)}
            required
            error={error ?? undefined}
          />
        </div>
        <Button type="submit" loading={loading} className="shrink-0">
          <Github className="w-4 h-4" aria-hidden="true" />
          Connect
        </Button>
      </div>
    </form>
  );
}
