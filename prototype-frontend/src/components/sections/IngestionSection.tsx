import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  FileText,
  GitBranch,
  Globe,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import { motion } from 'motion/react';
import { INITIAL_SOURCES } from '../../data/sampleProject';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import type { IngestedSource, SourceKind } from '../../types/icecream';

const DOC_PRESETS = [
  { name: 'Thermal_SLA_Runbook.pdf', detail: 'PDF · 16 pages' },
  { name: 'Release_Checklist_2026.docx', detail: 'DOCX · 9 pages' },
  { name: 'Carrier_Webhook_Spec.pdf', detail: 'PDF · 24 pages' },
];

const REPO_PRESETS = [
  { name: 'northstar-labs/ingest-edge-firmware', branch: 'main' },
  { name: 'northstar-labs/design-tokens', branch: 'release/v3' },
  { name: 'northstar-labs/infra-terraform', branch: 'prod' },
];

export function IngestionSection() {
  const reducedMotion = useReducedMotion();
  const [imgError, setImgError] = useState(false);
  const [activeTab, setActiveTab] = useState<SourceKind>('document');
  const [sources, setSources] = useState<IngestedSource[]>(INITIAL_SOURCES);
  const [urlInput, setUrlInput] = useState('https://docs.northstar-relay.example/webhooks');
  const [urlError, setUrlError] = useState('');
  const [repoInput, setRepoInput] = useState('northstar-labs/alert-evaluator');
  const [branchInput, setBranchInput] = useState('main');
  const [repoError, setRepoError] = useState('');
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const simulateProcessing = (id: string, finalItems: string) => {
    const t1 = window.setTimeout(() => {
      setSources((prev) =>
        prev.map((s) => (s.id === id ? { ...s, status: 'parsing', progress: 44 } : s))
      );
    }, 420);

    const t2 = window.setTimeout(() => {
      setSources((prev) =>
        prev.map((s) => (s.id === id ? { ...s, status: 'indexing', progress: 80 } : s))
      );
    }, 1050);

    const t3 = window.setTimeout(() => {
      setSources((prev) =>
        prev.map((s) =>
          s.id === id
            ? { ...s, status: 'indexed', progress: 100, itemsCount: finalItems }
            : s
        )
      );
    }, 1700);

    timersRef.current.push(t1, t2, t3);
  };

  const enqueueSource = (name: string, kind: SourceKind, detail: string, finalItems: string) => {
    if (sources.some((s) => s.name.toLowerCase() === name.toLowerCase())) return;
    const id = `src-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setSources((prev) => [
      { id, name, kind, detail, itemsCount: 'Queued', status: 'queued', progress: 14 },
      ...prev,
    ]);
    simulateProcessing(id, finalItems);
  };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.split('.').pop()?.toUpperCase() || 'DOC';
    const sizeKb = Math.max(12, Math.round(file.size / 1024));
    enqueueSource(file.name, 'document', `${ext} · ${sizeKb} KB`, '14 sections');
    e.target.value = '';
  };

  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = urlInput.trim();
    try {
      const parsed = new URL(cleaned);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error('Protocol');
      setUrlError('');
      enqueueSource(cleaned, 'website', parsed.hostname, '19 pages');
      setUrlInput('');
    } catch {
      setUrlError('Enter a valid http:// or https:// URL.');
    }
  };

  const handleRepoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = repoInput.trim();
    if (!/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(cleaned)) {
      setRepoError('Use owner/repository format.');
      return;
    }
    setRepoError('');
    enqueueSource(cleaned, 'repository', `branch: ${branchInput.trim() || 'main'}`, '62 modules');
    setRepoInput('');
  };

  const handleRemove = (id: string) => {
    setSources((prev) => prev.filter((s) => s.id !== id));
  };

  const handleReindexAll = () => {
    setSources((prev) =>
      prev.map((s) => ({ ...s, status: 'queued', progress: 14, itemsCount: 'Re-indexing' }))
    );
    sources.forEach((s, i) => {
      const t = window.setTimeout(() => {
        simulateProcessing(
          s.id,
          s.kind === 'document'
            ? '18 sections'
            : s.kind === 'website'
              ? '26 pages'
              : '148 modules'
        );
      }, i * 220);
      timersRef.current.push(t);
    });
  };

  const indexedCount = sources.filter((s) => s.status === 'indexed').length;

  return (
    <section
      id="ingestion"
      aria-labelledby="ingestion-heading"
      className="relative border-t border-[#153D8A]/10 bg-[#EDF7FC] py-20 sm:py-28 text-[#07194D]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Crisp Minimal Header */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-2xl"
        >
          <h2
            id="ingestion-heading"
            className="font-display text-[clamp(2rem,4vw,3.3rem)] font-extrabold leading-[1.06] tracking-[-0.025em] text-[#07194D] text-balance"
          >
            Every source, one connected hub.
          </h2>
          <p className="mt-3 text-base sm:text-lg text-[#153D8A]/80">
            Drop documents, link docs sites, or connect GitHub repositories into one live index.
          </p>
        </motion.div>

        {/* Visual-First Two-Column Studio */}
        <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
          {/* Left Visual Showcase: Bespoke Artwork + Interactive Source Artifact Previews */}
          <div className="flex flex-col justify-between gap-5 lg:col-span-5">
            <div className="overflow-hidden rounded-3xl border border-[#153D8A]/12 bg-[#EDF7FC] shadow-[0_14px_40px_rgba(7,25,77,0.06)]">
              {!imgError ? (
                <picture>
                  <source srcSet="/product/ingestion-sources.webp" type="image/webp" />
                  <img
                    src="/src/assets/images/ingestion_sources_visual_1796915326829.jpg"
                    alt="Documents, web documentation, and GitHub repositories flowing into a unified ICECREAM index core"
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="aspect-[4/3] w-full object-cover select-none"
                  />
                </picture>
              ) : (
                <div className="aspect-[4/3] w-full bg-gradient-to-br from-[#EDF7FC] to-[#B8EDFF]/40" />
              )}
            </div>

            {/* Realistic Mini Source Preview Switchers */}
            <div
              role="tablist"
              aria-label="Choose source type"
              className="grid grid-cols-3 gap-3"
            >
              {/* PDF Thumbnail */}
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'document'}
                onClick={() => setActiveTab('document')}
                className={`group rounded-2xl border p-3.5 text-left transition-all cursor-pointer ${
                  activeTab === 'document'
                    ? 'border-[#07194D] bg-[#07194D] text-[#F5FCFF] shadow-md'
                    : 'border-[#153D8A]/14 bg-white text-[#07194D] hover:border-[#153D8A]/45'
                }`}
              >
                <div
                  aria-hidden="true"
                  className={`rounded-lg p-2 ${
                    activeTab === 'document' ? 'bg-[#153D8A]/60' : 'bg-[#F5FCFF]'
                  }`}
                >
                  <div className="h-1.5 w-8 rounded-full bg-[#64C8EF]" />
                  <div className="mt-1.5 h-1.5 w-full rounded-full bg-current opacity-20" />
                  <div className="mt-1 h-1.5 w-3/4 rounded-full bg-current opacity-15" />
                </div>
                <div className="mt-2.5 flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap">
                  <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>PDF / DOCX</span>
                </div>
              </button>

              {/* Website Docs Thumbnail */}
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'website'}
                onClick={() => setActiveTab('website')}
                className={`group rounded-2xl border p-3.5 text-left transition-all cursor-pointer ${
                  activeTab === 'website'
                    ? 'border-[#07194D] bg-[#07194D] text-[#F5FCFF] shadow-md'
                    : 'border-[#153D8A]/14 bg-white text-[#07194D] hover:border-[#153D8A]/45'
                }`}
              >
                <div
                  aria-hidden="true"
                  className={`rounded-lg p-2 ${
                    activeTab === 'website' ? 'bg-[#153D8A]/60' : 'bg-[#F5FCFF]'
                  }`}
                >
                  <div className="flex gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#36D8C4]" />
                    <span className="h-1.5 w-1.5 rounded-full bg-[#64C8EF]/60" />
                    <span className="h-1.5 w-8 rounded-full bg-current opacity-20" />
                  </div>
                  <div className="mt-2 h-3.5 rounded bg-[#36D8C4]/25" />
                </div>
                <div className="mt-2.5 flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap">
                  <Globe className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Website</span>
                </div>
              </button>

              {/* GitHub Repo Thumbnail */}
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'repository'}
                onClick={() => setActiveTab('repository')}
                className={`group rounded-2xl border p-3.5 text-left transition-all cursor-pointer ${
                  activeTab === 'repository'
                    ? 'border-[#07194D] bg-[#07194D] text-[#F5FCFF] shadow-md'
                    : 'border-[#153D8A]/14 bg-white text-[#07194D] hover:border-[#153D8A]/45'
                }`}
              >
                <div
                  aria-hidden="true"
                  className={`rounded-lg p-2 font-mono text-[9px] leading-tight ${
                    activeTab === 'repository'
                      ? 'bg-[#06133B] text-[#36D8C4]'
                      : 'bg-[#07194D] text-[#B8EDFF]'
                  }`}
                >
                  <div>src/api</div>
                  <div className="text-[#FFB84E]">index.ts</div>
                </div>
                <div className="mt-2.5 flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap">
                  <GitBranch className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>GitHub</span>
                </div>
              </button>
            </div>
          </div>

          {/* Right Interactive Workbench: Compact Input + Live Pipeline Queue */}
          <div className="flex flex-col justify-between rounded-3xl border border-[#153D8A]/12 bg-white p-6 sm:p-7 shadow-[0_14px_40px_rgba(7,25,77,0.05)] lg:col-span-7">
            {/* Active Source Input */}
            <div className="border-b border-[#153D8A]/10 pb-6">
              {activeTab === 'document' && (
                <div className="space-y-4">
                  <label className="flex items-center justify-between gap-4 rounded-2xl border border-dashed border-[#153D8A]/30 bg-[#F5FCFF] px-5 py-4 transition-colors hover:border-[#07194D] cursor-pointer">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#07194D] text-[#F5FCFF]">
                        <Upload className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#07194D]">
                          Upload PDF or DOCX
                        </p>
                        <p className="text-xs text-[#153D8A]/70">
                          Local browser simulation · Instant preview
                        </p>
                      </div>
                    </div>
                    <span className="rounded-lg border border-[#153D8A]/20 bg-white px-3 py-1.5 text-xs font-semibold text-[#07194D] whitespace-nowrap">
                      Choose File
                    </span>
                    <input
                      type="file"
                      accept=".pdf,.docx,.doc,.md,.txt"
                      onChange={handleFilePick}
                      className="sr-only"
                    />
                  </label>

                  <div className="flex flex-wrap items-center gap-2">
                    {DOC_PRESETS.map((doc) => {
                      const added = sources.some((s) => s.name === doc.name);
                      return (
                        <button
                          key={doc.name}
                          type="button"
                          disabled={added}
                          onClick={() =>
                            enqueueSource(doc.name, 'document', doc.detail, '15 sections')
                          }
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#153D8A]/18 bg-[#F5FCFF] px-3 py-1.5 text-xs font-semibold text-[#07194D] transition-colors hover:border-[#07194D] disabled:opacity-45 whitespace-nowrap cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5 text-[#153D8A]" aria-hidden="true" />
                          <span>{doc.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeTab === 'website' && (
                <form onSubmit={handleUrlSubmit} className="space-y-2.5">
                  <label htmlFor="ingest-url" className="block text-xs font-semibold text-[#153D8A]">
                    Documentation URL
                  </label>
                  <div className="flex flex-col gap-2.5 sm:flex-row">
                    <input
                      id="ingest-url"
                      type="url"
                      value={urlInput}
                      onChange={(e) => {
                        setUrlInput(e.target.value);
                        if (urlError) setUrlError('');
                      }}
                      placeholder="https://docs.example.com"
                      className="flex-1 rounded-xl border border-[#153D8A]/20 bg-[#F5FCFF] px-3.5 py-2.5 text-sm text-[#07194D] focus:border-[#07194D] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="min-h-[42px] rounded-xl bg-[#07194D] px-5 py-2.5 text-xs font-semibold text-[#F5FCFF] hover:bg-[#153D8A] whitespace-nowrap cursor-pointer"
                    >
                      Crawl URL
                    </button>
                  </div>
                  {urlError && (
                    <p role="alert" className="text-xs font-medium text-[#B42318]">
                      {urlError}
                    </p>
                  )}
                </form>
              )}

              {activeTab === 'repository' && (
                <form onSubmit={handleRepoSubmit} className="space-y-3">
                  <div className="flex flex-col gap-2.5 sm:flex-row">
                    <input
                      aria-label="GitHub repository owner and name"
                      type="text"
                      value={repoInput}
                      onChange={(e) => {
                        setRepoInput(e.target.value);
                        if (repoError) setRepoError('');
                      }}
                      placeholder="owner/repository"
                      className="flex-1 rounded-xl border border-[#153D8A]/20 bg-[#F5FCFF] px-3.5 py-2.5 font-mono text-xs text-[#07194D] focus:border-[#07194D] focus:outline-none"
                    />
                    <input
                      aria-label="Branch name"
                      type="text"
                      value={branchInput}
                      onChange={(e) => setBranchInput(e.target.value)}
                      placeholder="main"
                      className="w-full sm:w-28 rounded-xl border border-[#153D8A]/20 bg-[#F5FCFF] px-3 py-2.5 font-mono text-xs text-[#07194D] focus:border-[#07194D] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="min-h-[42px] rounded-xl bg-[#07194D] px-5 py-2.5 text-xs font-semibold text-[#F5FCFF] hover:bg-[#153D8A] whitespace-nowrap cursor-pointer"
                    >
                      Connect
                    </button>
                  </div>
                  {repoError && (
                    <p role="alert" className="text-xs font-medium text-[#B42318]">
                      {repoError}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {REPO_PRESETS.map((rp) => (
                      <button
                        key={rp.name}
                        type="button"
                        onClick={() => {
                          setRepoInput(rp.name);
                          setBranchInput(rp.branch);
                          setRepoError('');
                        }}
                        className="rounded-lg border border-[#153D8A]/18 bg-[#F5FCFF] px-2.5 py-1 font-mono text-[11px] text-[#153D8A] hover:border-[#07194D] hover:text-[#07194D] cursor-pointer"
                      >
                        {rp.name}
                      </button>
                    ))}
                  </div>
                </form>
              )}
            </div>

            {/* Live Connected Pipeline Queue */}
            <div className="mt-5 flex-1">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-[#07194D] tabular-nums">
                  Pipeline Queue · {indexedCount}/{sources.length} indexed
                </span>
                <button
                  type="button"
                  onClick={handleReindexAll}
                  disabled={sources.length === 0}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#153D8A]/18 px-3 py-1 text-xs font-semibold text-[#153D8A] hover:bg-[#EDF7FC] disabled:opacity-40 whitespace-nowrap cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Replay</span>
                </button>
              </div>

              {sources.length === 0 ? (
                <p className="py-10 text-center text-sm text-[#153D8A]/70">
                  Add any source above to run the ingestion pipeline.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-[#153D8A]/10">
                  {sources.map((src) => {
                    const Icon =
                      src.kind === 'document'
                        ? FileText
                        : src.kind === 'website'
                          ? Globe
                          : GitBranch;
                    return (
                      <li key={src.id} className="py-3.5 first:pt-1 last:pb-0">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EDF7FC] text-[#153D8A]">
                              <Icon className="h-4 w-4" aria-hidden="true" />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate font-mono text-xs font-medium text-[#07194D]">
                                {src.name}
                              </p>
                              <p className="text-[11px] text-[#153D8A]/70">{src.itemsCount}</p>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-2.5">
                            <span
                              className={`inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap ${
                                src.status === 'indexed' ? 'text-[#0F766E]' : 'text-[#153D8A]'
                              }`}
                            >
                              {src.status === 'indexed' ? (
                                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                              ) : (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                              )}
                              <span>{src.status === 'indexed' ? 'Indexed' : 'Processing'}</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemove(src.id)}
                              aria-label={`Remove ${src.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#153D8A]/50 hover:bg-[#EDF7FC] hover:text-[#B42318] cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EDF7FC]">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              src.status === 'indexed' ? 'bg-[#36D8C4]' : 'bg-[#64C8EF]'
                            }`}
                            style={{ width: `${src.progress}%` }}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
