import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  FileText,
  GitBranch,
  Globe,
  Loader2,
  Plus,
  Upload,
  X,
} from 'lucide-react';
import { motion, useScroll, useTransform } from 'motion/react';
import { INITIAL_SOURCES } from '../../data/sampleProject';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import type { IngestedSource, SourceKind } from '../../types/icecream';

export function ConvergenceScene() {
  const reducedMotion = useReducedMotion();
  const [imgError, setImgError] = useState(false);
  const [sources, setSources] = useState<IngestedSource[]>(INITIAL_SOURCES);
  const [drawerKind, setDrawerKind] = useState<SourceKind | null>(null);
  const [urlInput, setUrlInput] = useState('https://docs.northstar-relay.example/webhooks');
  const [repoInput, setRepoInput] = useState('northstar-labs/alert-evaluator');
  const [inputError, setInputError] = useState('');
  const timersRef = useRef<number[]>([]);
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  // Gentle background parallax & scroll-driven convergence toward the central hub
  const bgY = useTransform(scrollYProgress, [0, 1], reducedMotion ? [0, 0] : [-28, 28]);
  const leftCardX = useTransform(scrollYProgress, [0.08, 0.48], reducedMotion ? [0, 0] : [-46, 0]);
  const rightCardX = useTransform(scrollYProgress, [0.08, 0.48], reducedMotion ? [0, 0] : [46, 0]);
  const bottomCardY = useTransform(scrollYProgress, [0.1, 0.5], reducedMotion ? [0, 0] : [36, 0]);
  const lineDraw = useTransform(scrollYProgress, [0.14, 0.54], reducedMotion ? [1, 1] : [0, 1]);
  const hubScale = useTransform(scrollYProgress, [0.14, 0.52], reducedMotion ? [1, 1] : [0.92, 1]);

  const simulateIndex = (id: string, finalLabel: string) => {
    const t1 = window.setTimeout(() => {
      setSources((prev) =>
        prev.map((s) => (s.id === id ? { ...s, status: 'parsing', progress: 48 } : s))
      );
    }, 450);
    const t2 = window.setTimeout(() => {
      setSources((prev) =>
        prev.map((s) => (s.id === id ? { ...s, status: 'indexing', progress: 82 } : s))
      );
    }, 1050);
    const t3 = window.setTimeout(() => {
      setSources((prev) =>
        prev.map((s) =>
          s.id === id ? { ...s, status: 'indexed', progress: 100, itemsCount: finalLabel } : s
        )
      );
    }, 1650);
    timersRef.current.push(t1, t2, t3);
  };

  const addDemoSource = (name: string, kind: SourceKind, detail: string, itemsCount: string) => {
    if (sources.some((s) => s.name.toLowerCase() === name.toLowerCase())) return;
    const id = `hub-src-${Date.now()}`;
    setSources((prev) => [
      { id, name, kind, detail, itemsCount: 'Indexing...', status: 'queued', progress: 18 },
      ...prev,
    ]);
    simulateIndex(id, itemsCount);
  };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    addDemoSource(file.name, 'document', 'Local demo file', '14 nodes extracted');
    e.target.value = '';
  };

  const handleUrlAdd = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const parsed = new URL(urlInput.trim());
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error('url');
      setInputError('');
      addDemoSource(urlInput.trim(), 'website', parsed.hostname, '19 pages indexed');
      setUrlInput('');
    } catch {
      setInputError('Enter a valid https:// URL.');
    }
  };

  const handleRepoAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = repoInput.trim();
    if (!/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(cleaned)) {
      setInputError('Use owner/repository format.');
      return;
    }
    setInputError('');
    addDemoSource(cleaned, 'repository', 'GitHub · main', '62 modules mapped');
    setRepoInput('');
  };

  const docCount = sources.filter((s) => s.kind === 'document').length;
  const webCount = sources.filter((s) => s.kind === 'website').length;
  const repoCount = sources.filter((s) => s.kind === 'repository').length;

  return (
    <section
      id="ingestion"
      ref={sectionRef}
      aria-labelledby="convergence-heading"
      className="relative z-20 overflow-hidden bg-[#07194D] py-24 sm:py-32 lg:py-36 text-[#F5FCFF]"
    >
      <span id="extraction" className="sr-only" />
      <span id="hub" className="sr-only" />

      {/* Atmospheric Winter Night Aurora Backdrop (Slow Parallax) */}
      <motion.div
        style={{ y: bgY }}
        aria-hidden="true"
        className="pointer-events-none absolute -inset-y-12 inset-x-0 z-0 will-change-transform"
      >
        {!imgError ? (
          <picture>
            <source srcSet="/winter/story/02-hub-convergence.webp" type="image/webp" />
            <img
              src="/src/assets/images/winter_hub_convergence_1796916765178.jpg"
              alt=""
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover object-bottom opacity-80 select-none"
            />
          </picture>
        ) : (
          <div className="h-full w-full bg-gradient-to-b from-[#07194D] via-[#0C2566] to-[#07194D]" />
        )}
      </motion.div>

      {/* Seamless Top & Bottom Atmospheric Gradients */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-28 bg-gradient-to-b from-[#07194D] to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-36 bg-gradient-to-b from-transparent via-[#07194D]/65 to-[#F5FCFF]"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Minimal Scene 2 Heading */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto max-w-2xl text-center"
        >
          <h2
            id="convergence-heading"
            className="font-display text-[clamp(2.1rem,4.5vw,3.6rem)] font-extrabold leading-[1.06] tracking-[-0.025em] text-[#F5FCFF] text-balance"
          >
            Knowledge comes together.
          </h2>
          <p className="mt-3.5 text-base sm:text-lg text-[#B8EDFF]/85">
            Sources flow into one glowing hub—organized into connected nodes.
          </p>
        </motion.div>

        {/* Scroll-Choreographed Convergence Visual Canvas */}
        <div className="relative mx-auto mt-14 max-w-5xl">
          {/* Desktop Animated SVG Connection Lines + Travelling Cyan & Amber Particles */}
          <svg
            viewBox="0 0 960 440"
            aria-hidden="true"
            className="pointer-events-none hidden lg:block absolute inset-0 h-full w-full"
          >
            <defs>
              <radialGradient id="hubAuroraGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#36D8C4" stopOpacity="0.42" />
                <stop offset="55%" stopColor="#64C8EF" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#07194D" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Soft Ambient Halo Behind Central Knowledge Hub */}
            <circle cx="480" cy="212" r="145" fill="url(#hubAuroraGlow)" />

            {/* Progressive Scroll-Drawn Curved Cyan & Amber Streams */}
            <motion.path
              id="path-docs"
              d="M 195 106 C 315 106, 355 186, 442 206"
              fill="none"
              stroke="#36D8C4"
              strokeWidth="2"
              strokeLinecap="round"
              style={{ pathLength: lineDraw }}
            />
            <motion.path
              id="path-web"
              d="M 765 106 C 645 106, 605 186, 518 206"
              fill="none"
              stroke="#64C8EF"
              strokeWidth="2"
              strokeLinecap="round"
              style={{ pathLength: lineDraw }}
            />
            <motion.path
              id="path-code"
              d="M 480 356 C 480 315, 480 290, 480 256"
              fill="none"
              stroke="#FFB84E"
              strokeWidth="2"
              strokeLinecap="round"
              style={{ pathLength: lineDraw }}
            />

            {/* Subtle Secondary Output Filaments (Hub -> Organized Knowledge Nodes) */}
            <motion.path
              d="M 432 228 C 350 264, 275 292, 200 326"
              fill="none"
              stroke="#B8EDFF"
              strokeOpacity="0.32"
              strokeWidth="1.25"
              strokeDasharray="4 6"
              style={{ pathLength: lineDraw }}
            />
            <motion.path
              d="M 528 228 C 610 264, 685 292, 760 326"
              fill="none"
              stroke="#B8EDFF"
              strokeOpacity="0.32"
              strokeWidth="1.25"
              strokeDasharray="4 6"
              style={{ pathLength: lineDraw }}
            />

            {/* Travelling Data Particles (Disabled under reduced-motion) */}
            {!reducedMotion && (
              <>
                <circle r="4" fill="#36D8C4">
                  <animateMotion dur="3.4s" repeatCount="indefinite" path="M 195 106 C 315 106, 355 186, 442 206" />
                </circle>
                <circle r="3" fill="#FFB84E">
                  <animateMotion dur="3.4s" begin="1.7s" repeatCount="indefinite" path="M 195 106 C 315 106, 355 186, 442 206" />
                </circle>
                <circle r="4" fill="#64C8EF">
                  <animateMotion dur="3.8s" begin="0.4s" repeatCount="indefinite" path="M 765 106 C 645 106, 605 186, 518 206" />
                </circle>
                <circle r="3.5" fill="#FFB84E">
                  <animateMotion dur="2.9s" begin="0.9s" repeatCount="indefinite" path="M 480 356 C 480 315, 480 290, 480 256" />
                </circle>
              </>
            )}
          </svg>

          {/* Interactive Spatial Node Layout */}
          <div className="relative grid grid-cols-1 gap-5 lg:h-[440px] lg:block">
            {/* Source Node 1: Documents (Top Left -> slides gently inward) */}
            <motion.button
              type="button"
              style={{ x: leftCardX }}
              onClick={() => {
                setInputError('');
                setDrawerKind(drawerKind === 'document' ? null : 'document');
              }}
              aria-expanded={drawerKind === 'document'}
              className={`w-full lg:w-56 lg:absolute lg:left-[2%] lg:top-[14%] rounded-2xl border px-5 py-4 text-left backdrop-blur-md transition-colors cursor-pointer ${
                drawerKind === 'document'
                  ? 'border-[#36D8C4] bg-[#153D8A]/85'
                  : 'border-[#B8EDFF]/25 bg-[#0A205C]/80 hover:border-[#36D8C4]/70'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-display text-base font-bold text-[#F5FCFF]">
                  <FileText className="h-4 w-4 text-[#36D8C4]" aria-hidden="true" />
                  Documents
                </span>
                <span className="font-mono text-xs text-[#36D8C4] tabular-nums">{docCount}</span>
              </div>
              <p className="mt-1.5 text-xs text-[#B8EDFF]/75">PDFs &amp; playbooks</p>
            </motion.button>

            {/* Source Node 2: Websites (Top Right -> slides gently inward) */}
            <motion.button
              type="button"
              style={{ x: rightCardX }}
              onClick={() => {
                setInputError('');
                setDrawerKind(drawerKind === 'website' ? null : 'website');
              }}
              aria-expanded={drawerKind === 'website'}
              className={`w-full lg:w-56 lg:absolute lg:right-[2%] lg:top-[14%] rounded-2xl border px-5 py-4 text-left backdrop-blur-md transition-colors cursor-pointer ${
                drawerKind === 'website'
                  ? 'border-[#64C8EF] bg-[#153D8A]/85'
                  : 'border-[#B8EDFF]/25 bg-[#0A205C]/80 hover:border-[#64C8EF]/70'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-display text-base font-bold text-[#F5FCFF]">
                  <Globe className="h-4 w-4 text-[#64C8EF]" aria-hidden="true" />
                  Websites
                </span>
                <span className="font-mono text-xs text-[#64C8EF] tabular-nums">{webCount}</span>
              </div>
              <p className="mt-1.5 text-xs text-[#B8EDFF]/75">Docs &amp; API references</p>
            </motion.button>

            {/* Central Glowing Knowledge Hub */}
            <motion.div
              style={{ scale: hubScale }}
              className="mx-auto flex h-44 w-44 sm:h-48 sm:w-48 lg:absolute lg:left-1/2 lg:top-[48%] lg:-translate-x-1/2 lg:-translate-y-1/2 flex-col items-center justify-center rounded-full border border-[#36D8C4]/55 bg-[#0B2362]/90 text-center shadow-[0_0_60px_rgba(54,216,196,0.28)] backdrop-blur-md"
            >
              <div
                aria-hidden="true"
                className="absolute inset-2 rounded-full border border-[#B8EDFF]/20"
              />
              <span className="font-mono text-[11px] font-semibold tracking-[0.16em] text-[#FFB84E]">
                ICECREAM HUB
              </span>
              <p className="mt-1 font-display text-2xl font-extrabold text-[#F5FCFF] tabular-nums">
                {sources.length} Sources
              </p>
              <p className="mt-1 text-xs text-[#36D8C4]">Connected graph</p>
            </motion.div>

            {/* Source Node 3: Codebase (Bottom Center -> slides gently upward) */}
            <motion.button
              type="button"
              style={{ y: bottomCardY }}
              onClick={() => {
                setInputError('');
                setDrawerKind(drawerKind === 'repository' ? null : 'repository');
              }}
              aria-expanded={drawerKind === 'repository'}
              className={`w-full lg:w-60 lg:absolute lg:left-1/2 lg:bottom-[2%] lg:-translate-x-1/2 rounded-2xl border px-5 py-4 text-left backdrop-blur-md transition-colors cursor-pointer ${
                drawerKind === 'repository'
                  ? 'border-[#FFB84E] bg-[#153D8A]/85'
                  : 'border-[#B8EDFF]/25 bg-[#0A205C]/80 hover:border-[#FFB84E]/75'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-display text-base font-bold text-[#F5FCFF]">
                  <GitBranch className="h-4 w-4 text-[#FFB84E]" aria-hidden="true" />
                  Codebase
                </span>
                <span className="font-mono text-xs text-[#FFB84E] tabular-nums">{repoCount}</span>
              </div>
              <p className="mt-1.5 text-xs text-[#B8EDFF]/75">Repositories &amp; modules</p>
            </motion.button>

            {/* Quiet Organized Knowledge Node Reflections (Desktop flanking bottom corners) */}
            <div className="hidden lg:block lg:absolute lg:left-[8%] lg:bottom-[14%] text-left">
              <p className="font-mono text-[11px] text-[#36D8C4]">Extracted</p>
              <p className="text-xs font-medium text-[#B8EDFF]/80">Outlines · Glossary</p>
            </div>
            <div className="hidden lg:block lg:absolute lg:right-[8%] lg:bottom-[14%] text-right">
              <p className="font-mono text-[11px] text-[#FFB84E]">Verified</p>
              <p className="text-xs font-medium text-[#B8EDFF]/80">Citations · Index</p>
            </div>
          </div>

          {/* Subtle Trigger / Live Interactive Source Drawer (Preserves full upload/URL/repo demo without clutter) */}
          <div className="mt-8 text-center">
            <button
              type="button"
              onClick={() => {
                setInputError('');
                setDrawerKind(drawerKind ? null : 'document');
              }}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#B8EDFF]/30 bg-[#0A205C]/80 px-4 py-2 text-xs font-semibold text-[#F5FCFF] backdrop-blur-md transition-colors hover:border-[#36D8C4] hover:bg-[#153D8A]/80 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 text-[#36D8C4]" aria-hidden="true" />
              <span>{drawerKind ? 'Hide source connector' : 'Try connecting a source'}</span>
            </button>
          </div>

          {drawerKind && (
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="mx-auto mt-5 max-w-2xl rounded-2xl border border-[#B8EDFF]/25 bg-[#07194D]/92 p-5 sm:p-6 backdrop-blur-md shadow-2xl"
            >
              <div className="flex items-center justify-between gap-3 border-b border-[#B8EDFF]/15 pb-3">
                <div className="flex gap-1.5">
                  {(
                    [
                      { id: 'document', label: 'Documents' },
                      { id: 'website', label: 'Websites' },
                      { id: 'repository', label: 'Codebase' },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setDrawerKind(t.id);
                        setInputError('');
                      }}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        drawerKind === t.id
                          ? 'bg-[#36D8C4] text-[#07194D]'
                          : 'text-[#B8EDFF] hover:text-[#F5FCFF]'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerKind(null)}
                  aria-label="Close source connector"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#B8EDFF] hover:bg-[#153D8A] cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-4">
                {drawerKind === 'document' && (
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#FFB84E] px-4 py-2 text-xs font-bold text-[#07194D] hover:bg-[#ffc773] cursor-pointer">
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Upload PDF / DOCX</span>
                      <input
                        type="file"
                        accept=".pdf,.docx,.md,.txt"
                        onChange={handleFilePick}
                        className="sr-only"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        addDemoSource(
                          'Thermal_SLA_Runbook.pdf',
                          'document',
                          'Sample PDF',
                          '15 sections indexed'
                        )
                      }
                      className="min-h-[40px] rounded-xl border border-[#B8EDFF]/25 px-3.5 py-2 text-xs font-semibold text-[#B8EDFF] hover:border-[#36D8C4] hover:text-[#F5FCFF] cursor-pointer"
                    >
                      + Add sample PDF
                    </button>
                  </div>
                )}

                {drawerKind === 'website' && (
                  <form onSubmit={handleUrlAdd} className="flex flex-col gap-2.5 sm:flex-row">
                    <input
                      aria-label="Website documentation URL"
                      type="url"
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      placeholder="https://docs.example.com"
                      className="flex-1 rounded-xl border border-[#B8EDFF]/25 bg-[#0A205C] px-3.5 py-2 text-xs text-[#F5FCFF] placeholder:text-[#B8EDFF]/50 focus:border-[#36D8C4] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="min-h-[40px] rounded-xl bg-[#FFB84E] px-4 py-2 text-xs font-bold text-[#07194D] hover:bg-[#ffc773] whitespace-nowrap cursor-pointer"
                    >
                      Connect URL
                    </button>
                  </form>
                )}

                {drawerKind === 'repository' && (
                  <form onSubmit={handleRepoAdd} className="flex flex-col gap-2.5 sm:flex-row">
                    <input
                      aria-label="GitHub repository"
                      type="text"
                      value={repoInput}
                      onChange={(e) => setRepoInput(e.target.value)}
                      placeholder="owner/repository"
                      className="flex-1 rounded-xl border border-[#B8EDFF]/25 bg-[#0A205C] px-3.5 py-2 font-mono text-xs text-[#F5FCFF] placeholder:text-[#B8EDFF]/50 focus:border-[#36D8C4] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="min-h-[40px] rounded-xl bg-[#FFB84E] px-4 py-2 text-xs font-bold text-[#07194D] hover:bg-[#ffc773] whitespace-nowrap cursor-pointer"
                    >
                      Connect Repo
                    </button>
                  </form>
                )}

                {inputError && (
                  <p role="alert" className="mt-2 text-xs text-[#FFB84E]">
                    {inputError}
                  </p>
                )}

                {/* Compact Connected List */}
                <ul className="mt-4 divide-y divide-[#B8EDFF]/10">
                  {sources.slice(0, 5).map((src) => (
                    <li key={src.id} className="flex items-center justify-between gap-3 py-2 text-xs">
                      <span className="truncate font-mono text-[#F5FCFF]">{src.name}</span>
                      <span className="inline-flex shrink-0 items-center gap-1.5 text-[#36D8C4]">
                        {src.status === 'indexed' ? (
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        )}
                        <span>{src.status === 'indexed' ? src.itemsCount : 'Syncing'}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </section>
  );
}
