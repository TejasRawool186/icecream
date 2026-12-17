"use client";

import { useState } from "react";
import { useApp } from "@/lib/context";
import { ApiError, projects } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Building2, FolderPlus, User as UserIcon, CheckCircle2 } from "lucide-react";

export default function SettingsPage() {
  const { user, org, project, loading, refresh } = useApp();
  const [newProjectName, setNewProjectName] = useState("");
  const [newProjectDesc, setNewProjectDesc] = useState("");
  const [creating, setCreating] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!org || !newProjectName.trim()) return;
    setCreating(true);
    setError(null);
    setMessage(null);
    try {
      const created = await projects.create({
        organization_id: org.id,
        name: newProjectName.trim(),
        description: newProjectDesc.trim() || undefined,
      });
      setNewProjectName("");
      setNewProjectDesc("");
      setMessage(`Project "${created.name}" created.`);
      refresh();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.detail : "Failed to create project."
      );
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto space-y-4">
        {[1, 2].map((i) => (
          <div
            key={i}
            className="h-28 rounded-xl bg-[#EDF7FC] animate-pulse"
            aria-hidden="true"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="font-display font-bold text-3xl text-[#07194D]">
          Workspace Settings
        </h1>
        <p className="text-[#153D8A]/80 mt-1">
          Manage your profile, organization, and active project configuration.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card variant="flat">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <UserIcon className="w-4 h-4 text-[#64C8EF]" aria-hidden="true" />
              Account Profile
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div>
              <span className="text-[#4A6A9B]">Name: </span>
              <span className="font-semibold text-[#07194D]">
                {user?.name || "—"}
              </span>
            </div>
            <div>
              <span className="text-[#4A6A9B]">Email: </span>
              <span className="font-semibold text-[#07194D]">
                {user?.email || "—"}
              </span>
            </div>
            <div>
              <span className="text-[#4A6A9B]">Auth Provider: </span>
              <span className="font-mono text-xs text-[#153D8A]">Clerk</span>
            </div>
          </CardContent>
        </Card>

        <Card variant="flat">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Building2 className="w-4 h-4 text-[#36D8C4]" aria-hidden="true" />
              Active Workspace
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div>
              <span className="text-[#4A6A9B]">Organization: </span>
              <span className="font-semibold text-[#07194D]">
                {org?.name || "—"}
              </span>
            </div>
            <div>
              <span className="text-[#4A6A9B]">Active Project: </span>
              <span className="font-semibold text-[#07194D]">
                {project?.name || "—"}
              </span>
            </div>
            <div>
              <span className="text-[#4A6A9B]">Project Status: </span>
              <span className="font-mono text-xs text-[#36D8C4] bg-[#07194D] px-2 py-0.5 rounded-full">
                {project?.status || "active"}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card variant="flat">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <FolderPlus className="w-4 h-4 text-[#FFB84E]" aria-hidden="true" />
            Create New Project
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreateProject} className="space-y-4 max-w-lg">
            <div>
              <label
                htmlFor="project-name"
                className="block text-sm font-medium text-[#07194D] mb-1"
              >
                Project Name
              </label>
              <Input
                id="project-name"
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                placeholder="e.g. Core Payments Platform"
                required
              />
            </div>
            <div>
              <label
                htmlFor="project-desc"
                className="block text-sm font-medium text-[#07194D] mb-1"
              >
                Description (optional)
              </label>
              <Input
                id="project-desc"
                value={newProjectDesc}
                onChange={(e) => setNewProjectDesc(e.target.value)}
                placeholder="Architecture docs, APIs, and onboarding materials"
              />
            </div>

            {message && (
              <p className="flex items-center gap-1.5 text-sm text-[#07194D]">
                <CheckCircle2
                  className="w-4 h-4 text-[#36D8C4]"
                  aria-hidden="true"
                />
                {message}
              </p>
            )}
            {error && (
              <p role="alert" className="text-sm text-berry">
                {error}
              </p>
            )}

            <Button type="submit" disabled={creating || !newProjectName.trim()}>
              {creating ? "Creating…" : "Create Project"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

