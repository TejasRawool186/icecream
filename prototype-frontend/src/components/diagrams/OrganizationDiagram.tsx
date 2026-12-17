import { ORG_NODES } from '../../data/sampleProject';
import type { OrgNode } from '../../types/icecream';

interface OrganizationDiagramProps {
  selectedId: string;
  onSelect: (node: OrgNode) => void;
}

function getInitials(name: string): string {
  const words = name.replace(/&/g, '').trim().split(/\s+/);
  return ((words[0]?.[0] || '') + (words[1]?.[0] || '')).toUpperCase();
}

export function OrganizationDiagram({ selectedId, onSelect }: OrganizationDiagramProps) {
  const selected = ORG_NODES.find((n) => n.id === selectedId) || ORG_NODES[0];
  const nodeMap = new Map(ORG_NODES.map((n) => [n.id, n]));

  const reportingEdges = ORG_NODES.filter((n) => n.parentId).map((child) => ({
    from: nodeMap.get(child.parentId!)!,
    to: child,
  }));

  const collabTargets = selected.collaboratesWith
    .map((id) => nodeMap.get(id))
    .filter((n): n is OrgNode => n !== undefined)
    .filter((n) => n.id !== selected.parentId && n.parentId !== selected.id);

  return (
    <div className="overflow-x-auto rounded-3xl border border-[#153D8A]/12 bg-white p-5 sm:p-7 shadow-[0_14px_40px_rgba(7,25,77,0.05)]">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 text-xs text-[#153D8A]/75">
        <span className="font-semibold text-[#07194D]">Northstar Relay · Sample Org</span>
        <span>Solid: Reporting · Animated turquoise: Collaboration</span>
      </div>

      <svg
        viewBox="0 0 840 364"
        role="img"
        aria-label="Interactive sample organization chart for Northstar Relay"
        className="mt-2 h-auto min-w-[620px] w-full"
      >
        <defs>
          <filter id="orgNodeShadow" x="-12%" y="-12%" width="124%" height="134%">
            <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#07194D" floodOpacity="0.08" />
          </filter>
        </defs>

        {/* Smooth Cubic Reporting Lines */}
        {reportingEdges.map(({ from, to }) => {
          const isHighlighted = from.id === selected.id || to.id === selected.id;
          const y1 = from.y + 30;
          const y2 = to.y - 30;
          const midY = (y1 + y2) / 2;
          return (
            <path
              key={`${from.id}-${to.id}`}
              d={`M ${from.x} ${y1} C ${from.x} ${midY}, ${to.x} ${midY}, ${to.x} ${y2}`}
              fill="none"
              stroke={isHighlighted ? '#153D8A' : '#64C8EF'}
              strokeOpacity={isHighlighted ? 0.85 : 0.42}
              strokeWidth={isHighlighted ? 2.5 : 1.5}
              style={{ transition: 'stroke-opacity 250ms ease, stroke-width 250ms ease' }}
            />
          );
        })}

        {/* Animated Cross-Team Collaboration Arcs */}
        {collabTargets.map((target) => (
          <path
            key={`collab-${selected.id}-${target.id}`}
            d={`M ${selected.x} ${selected.y + 30} Q ${(selected.x + target.x) / 2} ${Math.max(selected.y, target.y) + 68} ${target.x} ${target.y + 30}`}
            fill="none"
            stroke="#0E9F8E"
            strokeWidth="2.2"
            strokeDasharray="7 7"
            className="animate-dash-stream"
          />
        ))}

        {/* Polished Org Nodes */}
        {ORG_NODES.map((node) => {
          const isSelected = node.id === selected.id;
          const isPartner = selected.collaboratesWith.includes(node.id);
          const boxW = node.category === 'company' ? 208 : 168;
          const boxH = 60;
          const leftX = node.x - boxW / 2;
          const topY = node.y - boxH / 2;

          const fill = isSelected ? '#07194D' : isPartner ? '#EDF7FC' : '#FFFFFF';
          const stroke = isSelected ? '#FFB84E' : isPartner ? '#36D8C4' : '#153D8A';
          const strokeOpacity = isSelected || isPartner ? 1 : 0.16;

          const roleLabel =
            node.category === 'company'
              ? 'Organization'
              : node.category === 'department'
                ? 'Department'
                : 'Squad';

          return (
            <g
              key={node.id}
              role="button"
              tabIndex={0}
              aria-pressed={isSelected}
              aria-label={`${node.name} (${roleLabel})`}
              onClick={() => onSelect(node)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect(node);
                }
              }}
              filter="url(#orgNodeShadow)"
              className="cursor-pointer outline-none"
            >
              <rect
                x={leftX}
                y={topY}
                width={boxW}
                height={boxH}
                rx="14"
                fill={fill}
                stroke={stroke}
                strokeOpacity={strokeOpacity}
                strokeWidth={isSelected ? 2.5 : 1.5}
              />

              {/* Crisp Monogram Medallion */}
              <circle
                cx={leftX + 24}
                cy={node.y}
                r="14"
                fill={isSelected ? '#153D8A' : isPartner ? '#36D8C4' : '#EDF7FC'}
              />
              <text
                x={leftX + 24}
                y={node.y + 3.5}
                textAnchor="middle"
                fill={isSelected ? '#FFB84E' : '#07194D'}
                fontSize="9.5"
                fontWeight="700"
                fontFamily="var(--font-mono)"
              >
                {getInitials(node.name)}
              </text>

              <text
                x={leftX + 46}
                y={node.y - 4}
                fill={isSelected ? '#F5FCFF' : '#07194D'}
                fontSize="11.5"
                fontWeight="700"
                fontFamily="var(--font-display)"
              >
                {node.name}
              </text>
              <text
                x={leftX + 46}
                y={node.y + 13}
                fill={isSelected ? '#B8EDFF' : '#153D8A'}
                fontSize="10"
                fontWeight="500"
                fontFamily="var(--font-sans)"
              >
                {roleLabel}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
