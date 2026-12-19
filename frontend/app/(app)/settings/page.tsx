"use client";

import { useState } from "react";
import { Building2, CheckCircle2, FolderPlus, Snowflake, User as UserIcon } from "lucide-react";
import { useApp } from "@/lib/context";
import { ApiError, projects } from "@/lib/api";
import {
  ContentCard,
  ErrorState,
  FormField,
  LoadingState,
  PageContainer,
  PageHeader,
  useToast,
} from "@/components/dashboard/DashboardUI";
import { useWinterEffects } from "@/components/winter/WinterEffectsProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function SettingsPage() {
  const { user, org, project, loading, refresh } = useApp();
  const { enabled: winterEnabled, setEnabled: setWinterEnabled, reducedMotion } = useWinterEffects();
  const { pushToast } = useToast();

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
      const msg = `Project "${created.name}" created.`;
      setMessage(msg);
      pushToast(msg, "success");
      refresh();
    } catch (err) {
      const errMsg = err instanceof ApiError ? err.detail : "Failed to create project.";
      setError(errMsg);
      pushToast(errMsg, "error");
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return <LoadingState rows={2} />;
  }

  return (
    <PageContainer className="max-w-4xl">
      <PageHeader
        eyebrow="Configuration"
        title="Workspace Settings"
        description="Manage your profile, active workspace, winter theme preferences, and project creation."
      />

      <div className="grid gap-6 md:grid-cols-2">
        <ContentCard>
          <div className="flex items-center gap-2 mb-4">
            <UserIcon className="w-4 h-4 text-[#55C7E8]" aria-hidden="true" />
            <h2 className="font-heading font-bold text-lg text-[#102343]">
              Account Profile
            </h2>
          </div>
          <div className="space-y-2.5 text-sm">
            <div>
              <span className="text-[#64748B]">Name: </span>
              <span className="font-semibold text-[#102343]">{user?.name || "—"}</span>
            </div>
            <div>
              <span className="text-[#64748B]">Email: </span>
              <span className="font-semibold text-[#102343]">{user?.email || "—"}</span>
            </div>
            <div>
              <span className="text-[#64748B]">Auth Provider: </span>
              <span className="font-mono text-xs font-semibold text-[#123477]">Clerk</span>
            </div>
          </div>
        </ContentCard>

        <ContentCard>
          <div className="flex items-center gap-2 mb-4">
            <Building2 className="w-4 h-4 text-[#36D8C4]" aria-hidden="true" />
            <h2 className="font-heading font-bold text-lg text-[#102343]">
              Active Workspace
            </h2>
          </div>
          <div className="space-y-2.5 text-sm">
            <div>
              <span className="text-[#64748B]">Organization: </span>
              <span className="font-semibold text-[#102343]">{org?.name || "—"}</span>
            </div>
            <div>
              <span className="text-[#64748B]">Active Project: </span>
              <span className="font-semibold text-[#102343]">{project?.name || "—"}</span>
            </div>
            <div>
              <span className="text-[#64748B]">Project Status: </span>
              <span className="font-mono text-xs font-bold text-[#071B49] bg-[#FFB84D] px-2 py-0.5">
                {project?.status || "active"}
              </span>
            </div>
          </div>
        </ContentCard>
      </div>

      {/* Winter Effects Preference */}
      <ContentCard>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 bg-[#071B49] text-[#55C7E8] shrink-0">
              <Snowflake className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-heading font-bold text-base text-[#102343]">
                Winter Effects &amp; Snowfall
              </h2>
              <p className="text-sm text-[#64748B] mt-0.5">
                {reducedMotion
                  ? "Disabled automatically because your system prefers reduced motion."
                  : "Subtle Snowpile snowfall, icicles, and quiz celebration effects across the dashboard."}
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={winterEnabled && !reducedMotion}
            disabled={reducedMotion}
            onClick={() => setWinterEnabled(!winterEnabled)}
            className={`px-4 py-2 rounded-none border text-sm font-bold shrink-0 transition-colors ${
              winterEnabled && !reducedMotion
                ? "bg-[#FFB84D] text-[#071B49] border-[#071B49] shadow-[2px_2px_0px_#071B49]"
                : "bg-white text-[#64748B] border-[#DCE8F0] hover:border-[#071B49]"
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {winterEnabled && !reducedMotion ? "Enabled" : "Disabled"}
          </button>
        </div>
      </ContentCard>

      <ContentCard>
        <div className="flex items-center gap-2 mb-4">
          <FolderPlus className="w-4 h-4 text-[#FFB84D]" aria-hidden="true" />
          <h2 className="font-heading font-bold text-lg text-[#102343]">
            Create New Project
          </h2>
        </div>
        <form onSubmit={handleCreateProject} className="space-y-4 max-w-lg">
          <FormField label="Project Name" htmlFor="project-name">
            <Input
              id="project-name"
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              placeholder="e.g. Core Payments Platform"
              required
            />
          </FormField>

          <FormField label="Description (optional)" htmlFor="project-desc">
            <Input
              id="project-desc"
              value={newProjectDesc}
              onChange={(e) => setNewProjectDesc(e.target.value)}
              placeholder="Architecture docs, APIs, and onboarding materials"
            />
          </FormField>

          {message && (
            <p className="flex items-center gap-1.5 text-sm font-medium text-[#102343]">
              <CheckCircle2 className="w-4 h-4 text-[#36D8C4]" aria-hidden="true" />
              {message}
            </p>
          )}
          {error && <ErrorState message={error} />}

          <Button type="submit" disabled={creating || !newProjectName.trim()}>
            {creating ? "Creating…" : "Create Project"}
          </Button>
        </form>
      </ContentCard>
    </PageContainer>
  );
}
