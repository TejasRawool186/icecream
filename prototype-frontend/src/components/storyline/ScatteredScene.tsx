import { useRef, useState } from 'react';
import { FileCode2, FileText, GitBranch, Globe, Webhook } from 'lucide-react';
import { motion, useScroll, useTransform } from 'motion/react';
import { useReducedMotion } from '../../hooks/useReducedMotion';

export function ScatteredScene() {
  const reducedMotion = useReducedMotion();
  const [imgError, setImgError] = useState(false);
  const [focusedArtifact, setFocusedArtifact] = useState<string | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  // Gentle multi-layer parallax rates (mountains slowest, foreground pines & cards faster)
  const bgY = useTransform(scrollYProgress, [0, 1], reducedMotion ? [0, 0] : [-24, 28]);
  const pinesY = useTransform(scrollYProgress, [0, 1], reducedMotion ? [0, 0] : [26, -30]);
  const driftSlowY = useTransform(scrollYProgress, [0, 1], reducedMotion ? [0, 0] : [28, -28]);
  const driftMedY = useTransform(scrollYProgress, [0, 1], reducedMotion ? [0, 0] : [44, -42]);
  const driftFastY = useTransform(scrollYProgress, [0, 1], reducedMotion ? [0, 0] : [60, -56]);

  return (
    <section
      id="problem"
      ref={sectionRef}
      aria-labelledby="scattered-heading"
      className="relative z-20 overflow-hidden bg-[#F5FCFF] py-24 sm:py-32 lg:py-40 text-[#07194D]"
    >
      <span id="scattered" className="sr-only" />

      {/* Distant Winter Valley Illustration (Slowest Parallax Plane) */}
      <motion.div
        style={{ y: bgY }}
        aria-hidden="true"
        className="pointer-events-none absolute -inset-y-12 inset-x-0 z-0 will-change-transform"
      >
        {!imgError ? (
          <picture>
            <source srcSet="/winter/story/01-scattered-valley.webp" type="image/webp" />
            <img
              src="/src/assets/images/winter_valley_scattered_1796916765359.jpg"
              alt=""
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover object-bottom opacity-95 select-none"
            />
          </picture>
        ) : (
          <div className="h-full w-full bg-gradient-to-b from-[#F5FCFF] via-[#EDF7FC] to-[#D9F0FC]" />
        )}
      </motion.div>

      {/* Seamless Top Snow Blend from Mountain Hero + Bottom Twilight Blend into Scene 2 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-28 bg-gradient-to-b from-[#F5FCFF] to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-36 bg-gradient-to-b from-transparent via-[#07194D]/25 to-[#07194D]"
      />

      {/* Foreground Frosted Pine Silhouettes (Medium Parallax Plane) */}
      <motion.div
        style={{ y: pinesY }}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-4 z-[3] flex justify-between opacity-35 will-change-transform"
      >
        <svg viewBox="0 0 180 180" className="h-36 w-36 sm:h-48 sm:w-48 -ml-6">
          <path d="M52 24 L20 112 L84 112 Z" fill="#153D8A" />
          <path d="M52 56 L14 146 L90 146 Z" fill="#07194D" />
          <path d="M52 24 L37 64 L52 56 L67 64 Z" fill="#F5FCFF" />
          <path d="M118 62 L94 146 L142 146 Z" fill="#153D8A" opacity="0.7" />
        </svg>
        <svg viewBox="0 0 180 180" className="h-36 w-36 sm:h-48 sm:w-48 -mr-6">
          <path d="M124 22 L92 114 L156 114 Z" fill="#153D8A" />
          <path d="M124 54 L86 148 L162 148 Z" fill="#07194D" />
          <path d="M124 22 L109 62 L124 54 L139 62 Z" fill="#F5FCFF" />
          <path d="M62 68 L40 148 L84 148 Z" fill="#153D8A" opacity="0.7" />
        </svg>
      </motion.div>

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Minimal Storyline Title & Scene 1 Heading */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto max-w-2xl text-center"
        >
          <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] text-[#153D8A]">
            From scattered information to shared understanding
          </p>
          <h2
            id="scattered-heading"
            className="mt-3 font-display text-[clamp(2.1rem,4.5vw,3.6rem)] font-extrabold leading-[1.06] tracking-[-0.025em] text-[#07194D] text-balance"
          >
            Knowledge starts scattered.
          </h2>
          <p className="mt-3.5 text-base sm:text-lg text-[#153D8A]/85">
            Documents, code snippets, APIs, and repositories drift in separate corners.
          </p>
        </motion.div>

        {/* Spacious Floating Artifacts Constellation (Desktop) / Clean Staggered Grid (Mobile) */}
        <div className="relative mt-16 sm:mt-20 min-h-[430px] lg:min-h-[500px]">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:block">
            {/* Artifact 1: Floating PDF Sheet */}
            <motion.button
              type="button"
              style={{ y: driftSlowY }}
              initial={reducedMotion ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.55 }}
              onClick={() => setFocusedArtifact(focusedArtifact === 'pdf' ? null : 'pdf')}
              className={`group w-full lg:w-64 lg:absolute lg:left-[3%] lg:top-[6%] rounded-2xl border bg-white/84 p-5 text-left backdrop-blur-md shadow-[0_18px_45px_rgba(7,25,77,0.08)] transition-all hover:-translate-y-1 cursor-pointer ${
                focusedArtifact === 'pdf'
                  ? 'border-[#36D8C4] ring-2 ring-[#36D8C4]/30'
                  : 'border-white/80 hover:border-[#64C8EF]'
              }`}
            >
              <div className="flex items-center justify-between text-xs text-[#153D8A]">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <FileText className="h-4 w-4 text-[#153D8A]" aria-hidden="true" />
                  PDF
                </span>
                <span className="font-mono text-[11px] text-[#153D8A]/60">42 pages</span>
              </div>
              <p className="mt-2.5 font-mono text-xs font-medium text-[#07194D] truncate">
                System_Architecture.pdf
              </p>
              {/* Minimal visual paper lines */}
              <div aria-hidden="true" className="mt-3.5 space-y-2">
                <div className="h-1.5 w-3/4 rounded-full bg-[#153D8A]/20" />
                <div className="h-1.5 w-full rounded-full bg-[#64C8EF]/25" />
                <div className="h-1.5 w-2/3 rounded-full bg-[#153D8A]/12" />
              </div>
            </motion.button>

            {/* Artifact 2: Floating Minimal Code Window */}
            <motion.button
              type="button"
              style={{ y: driftFastY }}
              initial={reducedMotion ? false : { opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.6, delay: 0.08 }}
              onClick={() => setFocusedArtifact(focusedArtifact === 'code' ? null : 'code')}
              className={`group w-full lg:w-72 lg:absolute lg:right-[4%] lg:top-[2%] rounded-2xl border bg-[#07194D]/92 p-5 text-left text-[#F5FCFF] backdrop-blur-md shadow-[0_22px_50px_rgba(7,25,77,0.22)] transition-all hover:-translate-y-1 cursor-pointer ${
                focusedArtifact === 'code'
                  ? 'border-[#36D8C4] ring-2 ring-[#36D8C4]/40'
                  : 'border-[#B8EDFF]/25 hover:border-[#64C8EF]'
              }`}
            >
              <div className="flex items-center justify-between text-xs text-[#64C8EF]">
                <span className="inline-flex items-center gap-1.5 font-mono">
                  <FileCode2 className="h-4 w-4" aria-hidden="true" />
                  dispatch-api/index.ts
                </span>
                <span className="font-mono text-[10px] text-[#FFB84E]">TS</span>
              </div>
              <pre className="mt-3 overflow-hidden font-mono text-[11px] leading-5 text-[#B8EDFF]">
                <span className="text-[#64C8EF]">const</span> event = SensorSchema
                .<span className="text-[#36D8C4]">parse</span>(raw);{'\n'}
                <span className="text-[#64C8EF]">await</span> bus.
                <span className="text-[#FFB84E]">publish</span>(event);
              </pre>
            </motion.button>

            {/* Artifact 3: Floating Document Page (Center-Left Lower) */}
            <motion.button
              type="button"
              style={{ y: driftMedY }}
              initial={reducedMotion ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.55, delay: 0.14 }}
              onClick={() => setFocusedArtifact(focusedArtifact === 'doc' ? null : 'doc')}
              className={`group w-full lg:w-60 lg:absolute lg:left-[24%] lg:top-[46%] rounded-2xl border bg-white/80 p-5 text-left backdrop-blur-md shadow-[0_18px_45px_rgba(7,25,77,0.08)] transition-all hover:-translate-y-1 cursor-pointer ${
                focusedArtifact === 'doc'
                  ? 'border-[#36D8C4] ring-2 ring-[#36D8C4]/30'
                  : 'border-white/80 hover:border-[#64C8EF]'
              }`}
            >
              <div className="flex items-center justify-between text-xs text-[#153D8A]">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <Globe className="h-4 w-4 text-[#0E9F8E]" aria-hidden="true" />
                  Docs
                </span>
                <span className="font-mono text-[11px] text-[#153D8A]/60">26 pages</span>
              </div>
              <p className="mt-2 font-mono text-xs font-medium text-[#07194D] truncate">
                docs.northstar.example
              </p>
              <div aria-hidden="true" className="mt-3 flex gap-2">
                <div className="h-7 w-1/3 rounded-md bg-[#EDF7FC]" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-2 w-4/5 rounded-full bg-[#36D8C4]/35" />
                  <div className="h-1.5 w-full rounded-full bg-[#153D8A]/15" />
                </div>
              </div>
            </motion.button>

            {/* Artifact 4: Floating API Card (Center-Right Lower) */}
            <motion.button
              type="button"
              style={{ y: driftSlowY }}
              initial={reducedMotion ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.55, delay: 0.18 }}
              onClick={() => setFocusedArtifact(focusedArtifact === 'api' ? null : 'api')}
              className={`group w-full lg:w-64 lg:absolute lg:right-[18%] lg:top-[52%] rounded-2xl border bg-white/84 p-5 text-left backdrop-blur-md shadow-[0_18px_45px_rgba(7,25,77,0.08)] transition-all hover:-translate-y-1 cursor-pointer ${
                focusedArtifact === 'api'
                  ? 'border-[#36D8C4] ring-2 ring-[#36D8C4]/30'
                  : 'border-white/80 hover:border-[#64C8EF]'
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#07194D]">
                  <Webhook className="h-4 w-4 text-[#FFB84E]" aria-hidden="true" />
                  API
                </span>
                <span className="font-mono text-[11px] font-semibold text-[#0E9F8E]">POST</span>
              </div>
              <p className="mt-2.5 font-mono text-xs font-medium text-[#07194D]">
                /v2/shipments/:id/ack
              </p>
            </motion.button>

            {/* Artifact 5: Small Floating Repository Icon Card (Center High) */}
            <motion.button
              type="button"
              style={{ y: driftMedY }}
              initial={reducedMotion ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.55, delay: 0.22 }}
              onClick={() => setFocusedArtifact(focusedArtifact === 'repo' ? null : 'repo')}
              className={`group w-full sm:col-span-2 lg:w-56 lg:absolute lg:left-[41%] lg:top-[16%] rounded-2xl border bg-white/86 px-5 py-4 text-left backdrop-blur-md shadow-[0_18px_45px_rgba(7,25,77,0.09)] transition-all hover:-translate-y-1 cursor-pointer ${
                focusedArtifact === 'repo'
                  ? 'border-[#36D8C4] ring-2 ring-[#36D8C4]/30'
                  : 'border-white/85 hover:border-[#64C8EF]'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#07194D] text-[#36D8C4]">
                  <GitBranch className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="font-mono text-xs font-semibold text-[#07194D] truncate">
                    relay-platform
                  </p>
                  <p className="text-[11px] text-[#153D8A]/75">main · 148 modules</p>
                </div>
              </div>
            </motion.button>
          </div>
        </div>

        {/* Quiet Single-Line Directional Link to Scene 2 */}
        <div className="mt-8 text-center">
          <a
            href="#ingestion"
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#07194D]/80 transition-colors hover:text-[#07194D]"
          >
            <span>Scroll to bring them together</span>
            <span aria-hidden="true">↓</span>
          </a>
        </div>
      </div>
    </section>
  );
}
