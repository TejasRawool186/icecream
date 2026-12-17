import { useState } from 'react';
import { motion } from 'motion/react';
import { ARCH_NODES } from '../../data/sampleProject';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import type { ArchNode } from '../../types/icecream';
import { ArchitectureDiagram } from '../diagrams/ArchitectureDiagram';

interface ArchitectureSectionProps {
  onExploreArch: () => void;
}

const FILTERS = [
  { id: 'all', label: 'All Layers' },
  { id: 'interface', label: 'Frontend & API' },
  { id: 'core', label: 'Backend & Infra' },
  { id: 'data', label: 'Data & External' },
] as const;

export function ArchitectureSection({ onExploreArch }: ArchitectureSectionProps) {
  const reducedMotion = useReducedMotion();
  const [selectedId, setSelectedId] = useState<string>('arch-api');
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['id']>('all');

  const selected = ARCH_NODES.find((n) => n.id === selectedId) || ARCH_NODES[0];
  const depNodes = ARCH_NODES.filter((n) => selected.dependencies.includes(n.id));

  const handleSelect = (node: ArchNode) => {
    setSelectedId(node.id);
    onExploreArch();
  };

  return (
    <section
      id="architecture"
      aria-labelledby="arch-heading"
      className="relative bg-[#06133B] py-20 sm:py-28 text-[#F5FCFF]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-2xl"
          >
            <h2
              id="arch-heading"
              className="font-display text-[clamp(2rem,4vw,3.3rem)] font-extrabold leading-[1.06] tracking-[-0.025em] text-[#F5FCFF] text-balance"
            >
              See how everything connects.
            </h2>
            <p className="mt-3 text-base sm:text-lg text-[#B8EDFF]/80">
              Filter layers and trace live dependencies across services, queues, and data stores.
            </p>
          </motion.div>

          <div
            role="group"
            aria-label="Filter architecture layers"
            className="inline-flex flex-wrap gap-1 rounded-xl border border-[#B8EDFF]/18 bg-[#0B2058] p-1 self-start lg:self-auto"
          >
            {FILTERS.map((item) => {
              const active = filter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFilter(item.id)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#FFB84E] text-[#06133B]'
                      : 'text-[#B8EDFF] hover:text-[#F5FCFF]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
          <div className="lg:col-span-8">
            <ArchitectureDiagram
              selectedId={selectedId}
              filter={filter}
              onSelect={handleSelect}
            />
          </div>

          <motion.aside
            key={selected.id}
            initial={reducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col justify-between rounded-3xl border border-[#B8EDFF]/16 bg-[#0B2058] p-6 sm:p-7 lg:col-span-4"
          >
            <div>
              <p className="text-xs font-semibold text-[#FFB84E]">{selected.ownerTeam}</p>
              <h3 className="mt-1.5 font-display text-2xl font-bold text-[#F5FCFF]">
                {selected.label}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#B8EDFF]/85">{selected.summary}</p>

              <dl className="mt-6 space-y-4 border-t border-[#B8EDFF]/12 pt-5 text-xs">
                <div>
                  <dt className="font-semibold text-[#64C8EF]">Module</dt>
                  <dd className="mt-1 font-mono text-[#F5FCFF] break-all">{selected.modulePath}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-[#64C8EF]">Contract</dt>
                  <dd className="mt-1 font-mono text-[#F5FCFF]">{selected.apiContract}</dd>
                </div>
              </dl>
            </div>

            <div className="mt-6 border-t border-[#B8EDFF]/12 pt-5">
              <p className="text-xs font-semibold text-[#64C8EF]">Dependencies</p>
              {depNodes.length === 0 ? (
                <p className="mt-2 text-xs text-[#B8EDFF]/70">Leaf storage or external boundary</p>
              ) : (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {depNodes.map((dep) => (
                    <button
                      key={dep.id}
                      type="button"
                      onClick={() => handleSelect(dep)}
                      className="rounded-lg border border-[#36D8C4]/40 bg-[#06133B] px-3 py-1.5 text-xs font-semibold text-[#36D8C4] transition-colors hover:bg-[#153D8A] whitespace-nowrap cursor-pointer"
                    >
                      {dep.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </motion.aside>
        </div>
      </div>
    </section>
  );
}
