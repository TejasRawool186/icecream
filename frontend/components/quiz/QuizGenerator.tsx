"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Check,
  ChevronDown,
  FileText,
  Globe,
  GitBranch,
  RotateCcw,
  Sparkles,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  quizzes,
  sources,
  Source,
  QuizDetail,
  QuizMode,
  ApiError,
} from "@/lib/api";

const QUIZ_MODES: Array<{
  id: QuizMode;
  title: string;
  difficultyLabel: string;
  description: string;
}> = [
  {
    id: "quick_quiz",
    title: "Quick Quiz",
    difficultyLabel: "Beginner",
    description:
      "Quickly revise the most important concepts and key information from your uploaded sources.",
  },
  {
    id: "standard_assessment",
    title: "Standard Assessment",
    difficultyLabel: "Intermediate",
    description:
      "Test your understanding across the major topics, concepts, methodologies and important details.",
  },
  {
    id: "deep_assessment",
    title: "Deep Assessment",
    difficultyLabel: "Advanced",
    description:
      "Perform an in-depth assessment covering technical details, reasoning, practical implementation and relationships between sources.",
  },
];

const ACTIVITY_TYPES = [
  { id: "multiple_choice", label: "Multiple Choice" },
  { id: "true_false", label: "True / False" },
  { id: "fill_blank", label: "Fill in the Blank" },
  { id: "single_word", label: "Single Word" },
  { id: "yes_no", label: "Yes or No" },
  { id: "short_answer", label: "Short Answer" },
  { id: "odd_one_out", label: "Odd One Out" },
  { id: "guess_the_answer", label: "Guess the Answer" },
];

const SOURCE_TYPE_BADGE: Record<Source["source_type"], string> = {
  pdf: "PDF",
  docx: "DOCX",
  markdown: "MD",
  txt: "TXT",
  url: "URL",
  github: "GITHUB",
};

function SourceTypeIcon({ type }: { type: Source["source_type"] }) {
  if (type === "github")
    return <GitBranch className="w-3.5 h-3.5 shrink-0 text-text-secondary" aria-hidden="true" />;
  if (type === "url")
    return <Globe className="w-3.5 h-3.5 shrink-0 text-text-secondary" aria-hidden="true" />;
  return <FileText className="w-3.5 h-3.5 shrink-0 text-text-secondary" aria-hidden="true" />;
}

interface QuizGeneratorProps {
  projectId: string;
  onGenerated: (quiz: QuizDetail) => void;
}

export function QuizGenerator({ projectId, onGenerated }: QuizGeneratorProps) {
  const [title, setTitle] = useState("Knowledge Quiz");
  const [mode, setMode] = useState<QuizMode>("quick_quiz");
  const [types, setTypes] = useState<string[]>([
    "multiple_choice",
    "true_false",
    "fill_blank",
    "single_word",
    "yes_no",
    "short_answer",
    "odd_one_out",
    "guess_the_answer",
  ]);
  const [availableSources, setAvailableSources] = useState<Source[]>([]);
  const [sourcesLoading, setSourcesLoading] = useState(true);
  const [selectedSourceIds, setSelectedSourceIds] = useState<string[]>([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [statusText, setStatusText] = useState("");
  const [error, setError] = useState<string | null>(null);

  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    setSourcesLoading(true);
    sources
      .list(projectId)
      .then((list) => {
        if (!active) return;
        setAvailableSources(list);
        const readyIds = list.filter((s) => s.status === "done").map((s) => s.id);
        setSelectedSourceIds(readyIds);
      })
      .catch(() => {
        if (!active) return;
        setAvailableSources([]);
        setSelectedSourceIds([]);
      })
      .finally(() => {
        if (active) setSourcesLoading(false);
      });
    return () => {
      active = false;
    };
  }, [projectId]);

  useEffect(() => {
    if (!dropdownOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDropdownOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [dropdownOpen]);

  const readySources = useMemo(
    () => availableSources.filter((s) => s.status === "done"),
    [availableSources]
  );

  const pendingCount = availableSources.length - readySources.length;

  const selectionSummary = useMemo(() => {
    if (readySources.length === 0) return "No processed sources";
    if (selectedSourceIds.length === 0) return "Select knowledge sources...";
    if (selectedSourceIds.length === readySources.length) {
      return `All ${readySources.length} source${readySources.length === 1 ? "" : "s"} selected`;
    }
    if (selectedSourceIds.length === 1) {
      const single = readySources.find((s) => s.id === selectedSourceIds[0]);
      return single ? `1 selected · ${single.source_name}` : "1 source selected";
    }
    return `${selectedSourceIds.length} of ${readySources.length} sources selected`;
  }, [readySources, selectedSourceIds]);

  const toggleType = (id: string) => {
    setTypes((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    );
  };

  const toggleSource = (id: string) => {
    setSelectedSourceIds((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  };

  const selectAllSources = () => {
    setSelectedSourceIds(readySources.map((s) => s.id));
  };

  const clearSources = () => {
    setSelectedSourceIds([]);
  };

  const handleGenerate = async () => {
    if (readySources.length === 0) {
      setError("Upload and process at least one knowledge source (file, URL, or GitHub repo) first.");
      return;
    }
    if (selectedSourceIds.length === 0) {
      setError("Select at least one source from the dropdown.");
      return;
    }
    if (types.length === 0) {
      setError("Select at least one activity type.");
      return;
    }
    setError(null);
    setLoading(true);
    setStatusText("Analyzing sources, generating & validating questions with Gemini AI…");
    try {
      const quiz = await quizzes.generate(projectId, {
        title,
        mode,
        activity_types: types,
        source_ids: selectedSourceIds,
      });
      onGenerated(quiz);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.detail
          : "Failed to generate AI quiz. Please check your connection and try again."
      );
    } finally {
      setLoading(false);
      setStatusText("");
    }
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <label htmlFor="quiz-title" className="block text-sm font-body font-medium text-text-primary mb-1.5">
          Quiz title
        </label>
        <input
          id="quiz-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full h-11 px-4 rounded-none border border-[#07194D]/30 bg-white text-[#07194D] font-body focus:outline-none focus:ring-2 focus:ring-[#FFB84E]"
        />
      </div>

      {/* Knowledge Sources Dropdown with Checkboxes */}
      <div ref={dropdownRef} className="relative">
        <label
          htmlFor="sources-dropdown-trigger"
          className="block text-sm font-body font-medium text-text-primary mb-1.5"
        >
          Knowledge sources
        </label>

        {sourcesLoading ? (
          <div className="h-11 w-full rounded-md bg-ice/40 animate-pulse" aria-hidden="true" />
        ) : readySources.length === 0 ? (
          <div className="rounded-md border border-border-ice bg-surface-panel px-4 py-2.5 text-sm text-text-secondary flex items-center justify-between gap-3">
            <span>No processed sources available yet (PDF, DOCX, URL, or GitHub).</span>
            <Link href="/sources" className="font-semibold text-arctic hover:underline shrink-0">
              Add sources →
            </Link>
          </div>
        ) : (
          <>
            <button
              id="sources-dropdown-trigger"
              type="button"
              onClick={() => setDropdownOpen((o) => !o)}
              aria-haspopup="listbox"
              aria-expanded={dropdownOpen}
              className="w-full h-11 px-4 rounded-none border border-[#07194D]/30 bg-white text-[#07194D] font-body flex items-center justify-between gap-3 text-left focus:outline-none focus:ring-2 focus:ring-[#FFB84E]"
            >
              <span className="truncate text-sm">{selectionSummary}</span>
              <ChevronDown
                className={`w-4 h-4 shrink-0 text-text-secondary transition-transform duration-150 ${
                  dropdownOpen ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>

            {dropdownOpen && (
              <div
                role="listbox"
                aria-multiselectable="true"
                aria-label="Select knowledge sources"
                className="absolute left-0 right-0 top-full z-30 mt-1.5 rounded-md border border-border-arctic bg-white shadow-card overflow-hidden"
              >
                <div className="flex items-center justify-between px-3.5 py-2 border-b border-border-ice bg-surface-panel text-xs">
                  <span className="font-medium text-text-secondary">
                    {selectedSourceIds.length} of {readySources.length} selected
                  </span>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={selectAllSources}
                      className="font-semibold text-arctic hover:underline"
                    >
                      Select all
                    </button>
                    <span aria-hidden="true" className="text-border-arctic">·</span>
                    <button
                      type="button"
                      onClick={clearSources}
                      className="font-semibold text-text-secondary hover:text-text-primary hover:underline"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                <div className="max-h-60 overflow-y-auto divide-y divide-border-ice/50">
                  {readySources.map((src) => {
                    const checked = selectedSourceIds.includes(src.id);
                    return (
                      <label
                        key={src.id}
                        title={src.source_url || src.source_name}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 cursor-pointer hover:bg-ice/25 transition-colors"
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleSource(src.id)}
                            className="h-4 w-4 rounded border-border-arctic accent-arctic shrink-0 cursor-pointer"
                          />
                          <SourceTypeIcon type={src.source_type} />
                          <span className="text-sm font-medium text-text-primary truncate">
                            {src.source_name}
                          </span>
                        </span>
                        <span className="flex items-center gap-2 shrink-0">
                          <span className="rounded px-1.5 py-0.5 text-[10px] font-mono font-semibold uppercase bg-ice/50 text-arctic">
                            {SOURCE_TYPE_BADGE[src.source_type] ?? src.source_type}
                          </span>
                          {typeof src.chunk_count === "number" && src.chunk_count > 0 && (
                            <span className="text-xs text-text-secondary tabular-nums">
                              {src.chunk_count}c
                            </span>
                          )}
                        </span>
                      </label>
                    );
                  })}
                </div>

                {pendingCount > 0 && (
                  <div className="px-3.5 py-2 border-t border-border-ice bg-surface-panel text-xs text-text-secondary">
                    {pendingCount} source{pendingCount === 1 ? "" : "s"} still processing or unavailable.
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Three Finalized Generation Modes (no custom count or numeric ranges) */}
      <div>
        <p className="text-sm font-body font-medium text-text-primary mb-2">
          Assessment mode
        </p>
        <div className="grid gap-3">
          {QUIZ_MODES.map((m) => {
            const selected = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                aria-pressed={selected}
                className={`w-full rounded-none border p-4 text-left transition-all ${
                  selected
                    ? "border-[#07194D] bg-[#FFB84E] text-[#07194D] shadow-[2px_2px_0px_#07194D]"
                    : "border-[#07194D]/25 bg-white text-[#07194D] hover:border-[#07194D]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles
                      className="w-4 h-4 shrink-0 text-[#07194D]"
                      aria-hidden="true"
                    />
                    <span className="font-heading font-bold text-base text-[#07194D]">
                      {m.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-none border px-2.5 py-0.5 text-xs font-bold ${
                        selected
                          ? "border-[#07194D] bg-white text-[#07194D]"
                          : "border-[#07194D]/20 bg-[#F5FCFF] text-[#07194D]"
                      }`}
                    >
                      {m.difficultyLabel}
                    </span>
                    {selected && (
                      <Check className="w-4 h-4 text-[#07194D] shrink-0" aria-hidden="true" />
                    )}
                  </div>
                </div>
                <p
                  className={`mt-1.5 text-xs sm:text-sm leading-relaxed ${
                    selected ? "text-[#07194D] font-medium" : "text-[#334155]"
                  }`}
                >
                  {m.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Activity types */}
      <div>
        <p className="text-sm font-body font-medium text-text-primary mb-2">
          Activity types
        </p>
        <div className="flex flex-wrap gap-2">
          {ACTIVITY_TYPES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => toggleType(t.id)}
              aria-pressed={types.includes(t.id)}
              className={
                types.includes(t.id)
                  ? "px-3 py-1.5 rounded-none text-sm font-body font-bold bg-[#FFB84E] text-[#07194D] border border-[#07194D] shadow-[1px_1px_0px_#07194D]"
                  : "px-3 py-1.5 rounded-none text-sm font-body font-medium bg-white border border-[#07194D]/25 text-[#07194D] hover:border-[#07194D] transition-colors"
              }
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {statusText && (
        <p role="status" className="text-xs text-text-secondary font-medium">
          {statusText}
        </p>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-md border border-berry/30 bg-berry/10 px-3.5 py-2.5 text-sm text-berry flex items-center justify-between gap-3"
        >
          <span>⚠ {error}</span>
          <button
            type="button"
            onClick={handleGenerate}
            className="inline-flex items-center gap-1 font-semibold underline shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      <Button
        onClick={handleGenerate}
        loading={loading}
        size="lg"
        className="w-full"
      >
        <Zap className="w-5 h-5" aria-hidden="true" />
        {loading ? "Generating AI quiz…" : "Generate Quiz"}
      </Button>
    </div>
  );
}
