import { ARCH_EDGES, ARCH_NODES } from '../../data/sampleProject';
import type { ArchCategory, ArchNode } from '../../types/icecream';

interface ArchitectureDiagramProps {
  selectedId: string;
  filter: 'all' | 'interface' | 'core' | 'data';
  onSelect: (node: ArchNode) => void;
}

const CATEGORY_META: Record<ArchCategory, { label: string; color: string }> = {
  frontend: { label: 'Frontend', color: '#64C8EF' },
  api: { label: 'API Layer', color: '#36D8C4' },
  backend: { label: 'Backend', color: '#9F8BFF' },
  product: { label: 'Domain Worker', color: '#9F8BFF' },
  infrastructure: { label: 'Infrastructure', color: '#B8EDFF' },
  database: { label: 'Database', color: '#FFB84E' },
  external: { label: 'External', color: '#7AA7D9' },
};

function matchesFilter(cat: ArchCategory, filter: 'all' | 'interface' | 'core' | 'data'): boolean {
  if (filter === 'all') return true;
  if (filter === 'interface') return cat === 'frontend' || cat === 'api';
  if (filter === 'core') return cat === 'backend' || cat === 'product' || cat === 'infrastructure';
  return cat === 'database' || cat === 'external';
}

export function ArchitectureDiagram({
  selectedId,
  filter,
  onSelect,
}: ArchitectureDiagramProps) {
  const nodeMap = new Map(ARCH_NODES.map((n) => [n.id, n]));

  const relatedNodeIds = new Set<string>([selectedId]);
  ARCH_EDGES.forEach((edge) => {
    if (edge.from === selectedId) relatedNodeIds.add(edge.to);
    if (edge.to === selectedId) relatedNodeIds.add(edge.from);
  });

  return (
    <div className="ice-grid-dark overflow-x-auto rounded-3xl border border-[#B8EDFF]/18 bg-[#081A4B] p-5 sm:p-7 shadow-[0_24px_65px_rgba(2,8,28,0.45)]">
      {/* Compact Visual Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#B8EDFF]/12 pb-4 text-xs text-[#B8EDFF]/80">
        <span className="font-semibold text-[#F5FCFF]">
          Live Dependency Topology · Click any service
        </span>
        <div className="flex flex-wrap items-center gap-4 text-[11px]">
          <span className="text-[#64C8EF]">Frontend</span>
          <span className="text-[#36D8C4]">API</span>
          <span className="text-[#9F8BFF]">Backend</span>
          <span className="text-[#FFB84E]">Database</span>
        </div>
      </div>

      <svg
        viewBox="0 0 768 436"
        role="img"
        aria-label="Interactive system architecture diagram for Northstar Relay"
        className="mt-4 h-auto min-w-[640px] w-full"
      >
        <defs>
          <marker
            id="arch-arrow-muted"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="5.5"
            markerHeight="5.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#64C8EF" fillOpacity="0.35" />
          </marker>
          <marker
            id="arch-arrow-active"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6.5"
            markerHeight="6.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#36D8C4" />
          </marker>
        </defs>

        {/* Subtle Architectural Layer Bands */}
        {[
          { y: 18, h: 118, title: 'EDGE & INTERFACE' },
          { y: 156, h: 118, title: 'INGESTION, STREAMING & WORKERS' },
          { y: 294, h: 118, title: 'STORAGE & EXTERNAL SERVICES' },
        ].map((band) => (
          <g key={band.title}>
            <rect
              x="16"
              y={band.y}
              width="736"
              height={band.h}
              rx="16"
              fill="#0C2464"
              fillOpacity="0.38"
              stroke="#B8EDFF"
              strokeOpacity="0.08"
            />
            <text
              x="32"
              y={band.y + 20}
              fill="#64C8EF"
              fillOpacity="0.7"
              fontSize="9.5"
              fontWeight="600"
              letterSpacing="0.08em"
            >
              {band.title}
            </text>
          </g>
        ))}

        {/* Dependency Connections (with animated signal pulse on active edges) */}
        {ARCH_EDGES.map((edge) => {
          const from = nodeMap.get(edge.from);
          const to = nodeMap.get(edge.to);
          if (!from || !to) return null;

          const active = edge.from === selectedId || edge.to === selectedId;
          const x1 = from.x + from.w / 2;
          const y1 = from.y + from.h / 2;
          const x2 = to.x + to.w / 2;
          const y2 = to.y + to.h / 2;

          const dx = x2 - x1;
          const dy = y2 - y1;
          const startX = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? from.x + from.w : from.x) : x1;
          const startY = Math.abs(dx) > Math.abs(dy) ? y1 : dy > 0 ? from.y + from.h : from.y;
          const endX = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? to.x : to.x + to.w) : x2;
          const endY = Math.abs(dx) > Math.abs(dy) ? y2 : dy > 0 ? to.y : to.y + to.h;

          const midX = (startX + endX) / 2;
          const midY = (startY + endY) / 2;

          return (
            <g key={`${edge.from}-${edge.to}`}>
              <line
                x1={startX}
                y1={startY}
                x2={endX}
                y2={endY}
                stroke={active ? '#36D8C4' : '#64C8EF'}
                strokeOpacity={active ? 0.45 : 0.2}
                strokeWidth={active ? 2.5 : 1.3}
                markerEnd={active ? 'url(#arch-arrow-active)' : 'url(#arch-arrow-muted)'}
              />
              {active && (
                <>
                  <line
                    x1={startX}
                    y1={startY}
                    x2={endX}
                    y2={endY}
                    stroke="#36D8C4"
                    strokeWidth="2.5"
                    strokeDasharray="7 11"
                    className="animate-dash-stream"
                  />
                  <rect
                    x={midX - 36}
                    y={midY - 11}
                    width="72"
                    height="18"
                    rx="5"
                    fill="#06133B"
                    stroke="#36D8C4"
                    strokeOpacity="0.45"
                  />
                  <text
                    x={midX}
                    y={midY + 1.5}
                    textAnchor="middle"
                    fill="#F5FCFF"
                    fontSize="9"
                    fontWeight="600"
                    fontFamily="var(--font-mono)"
                  >
                    {edge.label}
                  </text>
                </>
              )}
            </g>
          );
        })}

        {/* Color-Coded Architecture Service Nodes */}
        {ARCH_NODES.map((node) => {
          const meta = CATEGORY_META[node.category];
          const isSelected = node.id === selectedId;
          const isRelated = relatedNodeIds.has(node.id);
          const inFilter = matchesFilter(node.category, filter);
          const opacity = inFilter ? (isSelected || isRelated ? 1 : 0.88) : 0.22;

          return (
            <g
              key={node.id}
              role="button"
              tabIndex={0}
              aria-pressed={isSelected}
              aria-label={`${node.label}, ${meta.label}`}
              onClick={() => onSelect(node)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect(node);
                }
              }}
              style={{ opacity, transition: 'opacity 220ms ease' }}
              className="cursor-pointer outline-none"
            >
              <rect
                x={node.x}
                y={node.y}
                width={node.w}
                height={node.h}
                rx="13"
                fill={isSelected ? '#153D8A' : '#06133B'}
                stroke={isSelected ? '#FFB84E' : isRelated ? meta.color : '#B8EDFF'}
                strokeOpacity={isSelected || isRelated ? 1 : 0.2}
                strokeWidth={isSelected ? 2.5 : 1.4}
              />

              {/* Subtle top hairline accent bar encoding service tier */}
              <rect
                x={node.x + 14}
                y={node.y + 10}
                width="26"
                height="3"
                rx="1.5"
                fill={meta.color}
              />

              <text
                x={node.x + 14}
                y={node.y + 30}
                fill={meta.color}
                fontSize="9.5"
                fontWeight="600"
                fontFamily="var(--font-sans)"
              >
                {meta.label}
              </text>
              <text
                x={node.x + 14}
                y={node.y + 51}
                fill="#F5FCFF"
                fontSize="12.5"
                fontWeight="700"
                fontFamily="var(--font-display)"
              >
                {node.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
