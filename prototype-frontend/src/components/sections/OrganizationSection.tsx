import { useState } from 'react';
import { motion } from 'motion/react';
import { ORG_NODES } from '../../data/sampleProject';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import type { OrgNode } from '../../types/icecream';
import { OrganizationDiagram } from '../diagrams/OrganizationDiagram';

interface OrganizationSectionProps {
  onExploreNode: (category: OrgNode['category']) => void;
}

export function OrganizationSection({ onExploreNode }: OrganizationSectionProps) {
  const reducedMotion = useReducedMotion();
  const [selectedId, setSelectedId] = useState<string>('team-ingest');

  const selected = ORG_NODES.find((n) => n.id === selectedId) || ORG_NODES[0];
  const collaborators = ORG_NODES.filter((n) => selected.collaboratesWith.includes(n.id));

  const handleSelect = (node: OrgNode) => {
    setSelectedId(node.id);
    onExploreNode(node.category);
  };

  return (
    <section
      id="organization"
      aria-labelledby="org-heading"
      className="relative border-t border-[#153D8A]/10 bg-[#EDF7FC] py-20 sm:py-28 text-[#07194D]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-2xl"
        >
          <h2
            id="org-heading"
            className="font-display text-[clamp(2rem,4vw,3.3rem)] font-extrabold leading-[1.06] tracking-[-0.025em] text-[#07194D] text-balance"
          >
            Know the people behind every system.
          </h2>
          <p className="mt-3 text-base sm:text-lg text-[#153D8A]/80">
            Select any department or squad to inspect ownership and cross-team handoffs.
          </p>
        </motion.div>

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
          <div className="lg:col-span-8">
            <OrganizationDiagram selectedId={selectedId} onSelect={handleSelect} />
          </div>

          {/* Sleek Motion-Animated Ownership Inspector */}
          <motion.aside
            key={selected.id}
            initial={reducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col justify-between rounded-3xl border border-[#153D8A]/12 bg-white p-6 sm:p-7 shadow-[0_14px_40px_rgba(7,25,77,0.05)] lg:col-span-4"
          >
            <div>
              <p className="text-xs font-semibold text-[#0E9F8E]">{selected.lead}</p>
              <h3 className="mt-1.5 font-display text-2xl font-bold text-[#07194D]">
                {selected.name}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#153D8A]/85">{selected.summary}</p>

              <div className="mt-6 border-t border-[#153D8A]/10 pt-5">
                <p className="text-xs font-semibold text-[#07194D]">Owns</p>
                <ul className="mt-2.5 space-y-2">
                  {selected.ownership.map((item) => (
                    <li
                      key={item}
                      className="rounded-lg bg-[#F5FCFF] px-3 py-2 font-mono text-xs text-[#07194D]"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-6 border-t border-[#153D8A]/10 pt-5">
              <p className="text-xs font-semibold text-[#07194D]">Partners</p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {collaborators.map((partner) => (
                  <button
                    key={partner.id}
                    type="button"
                    onClick={() => handleSelect(partner)}
                    className="rounded-lg border border-[#153D8A]/18 bg-[#F5FCFF] px-3 py-1.5 text-xs font-semibold text-[#153D8A] transition-colors hover:border-[#07194D] hover:text-[#07194D] whitespace-nowrap cursor-pointer"
                  >
                    {partner.name}
                  </button>
                ))}
              </div>
            </div>
          </motion.aside>
        </div>
      </div>
    </section>
  );
}
