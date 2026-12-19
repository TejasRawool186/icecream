"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Check,
  FileText,
  FolderPlus,
  Github,
  Globe,
  Layers,
  Network,
  Tag,
} from "lucide-react";
import { useApp } from "@/lib/context";
import { ApiError, explore, ProjectOverview, projects } from "@/lib/api";
import {
  ContentCard,
  EmptyState,
  ErrorState,
  FormField,
  LoadingState,
  ModalDialog,
  PageContainer,
  PageHeader,
  SectionHeading,
  StatCard,
  useToast,
} from "@/components/dashboard/DashboardUI";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";

const SOURCE_ICONS: Record<string, React.ReactNode> = {
  pdf: <FileText className="w-4 h-4 text-berry" aria-hidden="true" />,
  docx: <FileText className="w-4 h-4 text-[#071B49]" aria-hidden="true" />,
  markdown: <FileText className="w-4 h-4 text-[#36D8C4]" aria-hidden="true" />,
  txt: <FileText className="w-4 h-4 text-[#64748B]" aria-hidden="true" />,
  url: <Globe className="w-4 h-4 text-[#55C7E8]" aria-hidden="true" />,
  github: <Github className="w-4 h-4 text-[#071B49]" aria-hidden="true" />,
};

export default function ProjectExplorePage() {
  const {
    org,
    project,
    projectId,
    projectsList,
    setProjectId,
    loading: ctxLoading,
    refresh,
  } = useApp();
  const { pushToast } = useToast();

  const [data, setData] = useState<ProjectOverview | null>(null);
  const [allStats, setAllStats] = useState<Record<string, ProjectOverview>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  useEffect(() => {
    if (!projectId) return;
    let active = true;
    setLoading(true);
    setError(null);
    explore
      .overview(projectId)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((e) => {
        if (active)
          setError(
            e instanceof ApiError ? e.detail : "Failed to load project overview."
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [projectId]);

  useEffect(() => {
    if (projectsList.length === 0) return;
    let active = true;
    Promise.allSettled(
      projectsList.map((p) =>
        explore.overview(p.id).then((ov) => ({ id: p.id, ov }))
      )
    ).then((results) => {
      if (!active) return;
      const map: Record<string, ProjectOverview> = {};
      for (const r of results) {
        if (r.status === "fulfilled") {
          map[r.value.id] = r.value.ov;
        }
      }
      setAllStats(map);
    });
    return () => {
      active = false;
    };
  }, [projectsList]);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!org || !newName.trim()) return;
    setCreating(true);
    setCreateError(null);
    try {
      const created = await projects.create({
        organization_id: org.id,
        name: newName.trim(),
        description: newDesc.trim() || undefined,
      });
      setNewName("");
      setNewDesc("");
      setCreateOpen(false);
      pushToast(`Project "${created.name}" created.`, "success");
      try {
        localStorage.setItem("icecream_active_project_id", created.id);
      } catch {
        // ignore
      }
      refresh();
    } catch (err) {
      setCreateError(
        err instanceof ApiError ? err.detail : "Failed to create project."
      );
    } finally {
      setCreating(false);
    }
  };

  if (ctxLoading || loading) {
    return <LoadingState rows={3} />;
  }

  const pct =
    data && data.total_sources > 0
      ? Math.round((data.processed_sources / data.total_sources) * 100)
      : 0;

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Knowledge Overview"
        title={project ? project.name : "Project Explorer"}
        description="Inspect active project stats, switch between projects, or create a new project workspace."
        actions={
          <>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-2 rounded-none bg-[#FFB84D] text-[#071B49] border border-[#FFB84D] px-4 py-2.5 text-sm font-bold hover:bg-[#ffc66d] transition-colors cursor-pointer"
            >
              <FolderPlus className="w-4 h-4" aria-hidden="true" />
              <span>Create Project</span>
            </button>
            <Link
              href="/learn"
              className="inline-flex items-center gap-2 rounded-none bg-transparent text-white border border-[#FFB84D] px-4 py-2.5 text-sm font-semibold hover:bg-[#FFB84D] hover:text-[#071B49] transition-colors"
            >
              <span>Generate Quiz</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </>
        }
      />

      {error && <ErrorState message={error} />}

      {data && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Sources" value={data.total_sources} icon={Layers} />
            <StatCard label="Chunks" value={data.total_chunks} icon={BookOpen} />
            <StatCard label="Entities" value={data.total_entities} icon={Network} />
            <StatCard label="Topics" value={data.total_topics} icon={Tag} />
          </div>

          <ContentCard title="Source Processing">
            <div className="space-y-2.5">
              <div className="flex justify-between text-sm text-[#64748B]">
                <span>
                  {data.processed_sources} of {data.total_sources} sources processed
                </span>
                <span className="font-bold text-[#071B49] tabular-nums">{pct}%</span>
              </div>
              <Progress value={pct} />
            </div>
          </ContentCard>

          {data.sources.length > 0 ? (
            <ContentCard title="Connected Sources">
              <ul className="divide-y divide-[#DCE8F0]">
                {data.sources.map((src) => (
                  <li key={src.id} className="flex items-center gap-3 py-3">
                    <span aria-hidden="true">
                      {SOURCE_ICONS[src.source_type] ?? <FileText className="w-4 h-4" />}
                    </span>
                    <span className="flex-1 text-sm font-medium text-[#102343] truncate">
                      {src.source_name}
                    </span>
                    <Badge
                      variant={
                        src.status === "done"
                          ? "success"
                          : src.status === "error"
                            ? "error"
                            : "info"
                      }
                    >
                      {src.status}
                    </Badge>
                    <span className="text-xs text-[#64748B] font-mono shrink-0 tabular-nums">
                      {src.chunk_count} chunks
                    </span>
                  </li>
                ))}
              </ul>
            </ContentCard>
          ) : (
            <ContentCard>
              <EmptyState
                snowGlobe
                title="No sources connected yet"
                message="Upload documents, website URLs, or GitHub repositories in Knowledge Sources to populate this project."
                action={
                  <Link
                    href="/sources"
                    className="inline-flex items-center gap-2 rounded-none bg-[#FFB84D] text-[#071B49] border border-[#071B49] px-4 py-2 text-sm font-bold shadow-[2px_2px_0px_#071B49]"
                  >
                    <span>Go to Knowledge Sources</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                }
              />
            </ContentCard>
          )}
        </div>
      )}

      {/* All Projects Stats */}
      <div>
        <SectionHeading
          title={`All Projects (${projectsList.length})`}
          action={
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="text-xs font-bold uppercase tracking-wider text-[#071B49] hover:underline cursor-pointer"
            >
              + New Project
            </button>
          }
        />
        <div className="grid gap-4 md:grid-cols-2">
          {projectsList.map((p) => {
            const ov = allStats[p.id];
            const isActive = p.id === projectId;
            return (
              <ContentCard
                key={p.id}
                className={
                  isActive ? "border-[#071B49] border-t-4 border-t-[#FFB84D]" : ""
                }
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-heading font-bold text-base text-[#102343] truncate">
                        {p.name}
                      </h3>
                      {isActive && (
                        <span className="inline-flex items-center gap-1 bg-[#FFB84D] text-[#071B49] px-2 py-0.5 text-[10px] font-mono font-bold uppercase">
                          <Check className="w-3 h-3" aria-hidden="true" />
                          Active
                        </span>
                      )}
                    </div>
                    {p.description && (
                      <p className="text-xs text-[#64748B] mt-1 line-clamp-1">
                        {p.description}
                      </p>
                    )}
                  </div>
                  {!isActive && (
                    <button
                      type="button"
                      onClick={() => setProjectId(p.id)}
                      className="shrink-0 rounded-none border border-[#071B49] bg-white px-3 py-1.5 text-xs font-bold text-[#071B49] hover:bg-[#FFB84D] transition-colors cursor-pointer"
                    >
                      Select
                    </button>
                  )}
                </div>

                <div className="mt-4 grid grid-cols-4 gap-2 border-t border-[#DCE8F0] pt-3 text-center">
                  <div>
                    <p className="text-base font-display font-bold text-[#102343] tabular-nums">
                      {ov ? ov.total_sources : "—"}
                    </p>
                    <p className="text-[11px] text-[#64748B]">Sources</p>
                  </div>
                  <div>
                    <p className="text-base font-display font-bold text-[#102343] tabular-nums">
                      {ov ? ov.total_chunks : "—"}
                    </p>
                    <p className="text-[11px] text-[#64748B]">Chunks</p>
                  </div>
                  <div>
                    <p className="text-base font-display font-bold text-[#102343] tabular-nums">
                      {ov ? ov.total_entities : "—"}
                    </p>
                    <p className="text-[11px] text-[#64748B]">Entities</p>
                  </div>
                  <div>
                    <p className="text-base font-display font-bold text-[#102343] tabular-nums">
                      {ov ? ov.total_topics : "—"}
                    </p>
                    <p className="text-[11px] text-[#64748B]">Topics</p>
                  </div>
                </div>
              </ContentCard>
            );
          })}
        </div>
      </div>

      <ModalDialog
        open={createOpen}
        title="Create New Project"
        onClose={() => {
          setCreateOpen(false);
          setCreateError(null);
        }}
      >
        <form onSubmit={handleCreateProject} className="space-y-4">
          <FormField label="Project Name" htmlFor="modal-project-name">
            <Input
              id="modal-project-name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Core Payments Platform"
              required
            />
          </FormField>
          <FormField label="Description (optional)" htmlFor="modal-project-desc">
            <Input
              id="modal-project-desc"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Architecture docs, APIs, and onboarding materials"
            />
          </FormField>
          {createError && <ErrorState message={createError} />}
          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setCreateOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              loading={creating}
              disabled={!newName.trim()}
            >
              Create Project
            </Button>
          </div>
        </form>
      </ModalDialog>
    </PageContainer>
  );
}
