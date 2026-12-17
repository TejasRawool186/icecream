import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, FileCode2, Folder } from 'lucide-react';
import { motion } from 'motion/react';
import { REPO_TREE } from '../../data/sampleProject';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import type { RepoFileNode } from '../../types/icecream';

interface CodebaseSectionProps {
  onExploreCodebase: () => void;
}

function flattenFiles(nodes: RepoFileNode[]): RepoFileNode[] {
  const out: RepoFileNode[] = [];
  for (const node of nodes) {
    if (node.type === 'file') out.push(node);
    if (node.children) out.push(...flattenFiles(node.children));
  }
  return out;
}

const TOKEN_RE =
  /('[^']*'|"[^"]*"|\b(?:import|from|export|function|async|await|const|return|if|type|typeof)\b|\b[A-Z][A-Za-z0-9_]*\b)/g;

function HighlightedLine({ line }: { line: string }) {
  if (!line) return <span> </span>;
  const parts = line.split(TOKEN_RE);
  return (
    <>
      {parts.map((part, idx) => {
        if (!part) return null;
        if (/^['"]/.test(part)) {
          return (
            <span key={idx} className="text-[#36D8C4]">
              {part}
            </span>
          );
        }
        if (
          /^(import|from|export|function|async|await|const|return|if|type|typeof)$/.test(part)
        ) {
          return (
            <span key={idx} className="text-[#64C8EF]">
              {part}
            </span>
          );
        }
        if (/^[A-Z][A-Za-z0-9_]*$/.test(part)) {
          return (
            <span key={idx} className="text-[#FFB84E]">
              {part}
            </span>
          );
        }
        return (
          <span key={idx} className="text-[#F5FCFF]">
            {part}
          </span>
        );
      })}
    </>
  );
}

export function CodebaseSection({ onExploreCodebase }: CodebaseSectionProps) {
  const reducedMotion = useReducedMotion();
  const allFiles = useMemo(() => flattenFiles(REPO_TREE), []);
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({
    'folder-apps': true,
    'folder-services': true,
    'folder-packages': true,
  });
  const [selectedFileId, setSelectedFileId] = useState<string>(allFiles[1]?.id || allFiles[0].id);

  const selectedFile = allFiles.find((f) => f.id === selectedFileId) || allFiles[0];

  const toggleFolder = (folderId: string) => {
    setExpandedFolders((prev) => ({ ...prev, [folderId]: !prev[folderId] }));
  };

  const handleSelectFile = (file: RepoFileNode) => {
    setSelectedFileId(file.id);
    onExploreCodebase();
  };

  const jumpToDependencyPath = (depPath: string) => {
    const target = allFiles.find((f) => f.path === depPath);
    if (target) handleSelectFile(target);
  };

  const codeLines = (selectedFile.snippet || '').split('\n');

  return (
    <section
      id="codebase"
      aria-labelledby="codebase-heading"
      className="relative bg-[#F5FCFF] py-20 sm:py-28 text-[#07194D]"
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
            id="codebase-heading"
            className="font-display text-[clamp(2rem,4vw,3.3rem)] font-extrabold leading-[1.06] tracking-[-0.025em] text-[#07194D] text-balance"
          >
            Navigate from entry point to impact.
          </h2>
          <p className="mt-3 text-base sm:text-lg text-[#153D8A]/80">
            Inspect highlighted entry points and jump directly across module dependencies.
          </p>
        </motion.div>

        <div className="mt-10 overflow-hidden rounded-3xl border border-[#153D8A]/12 bg-white shadow-[0_18px_50px_rgba(7,25,77,0.06)]">
          {/* Sleek IDE Window Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#153D8A]/10 bg-[#06133B] px-5 py-3.5 text-xs text-[#B8EDFF]">
            <div className="flex items-center gap-3">
              <div aria-hidden="true" className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#B8EDFF]/25" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#B8EDFF]/25" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#B8EDFF]/25" />
              </div>
              <span className="font-mono font-medium text-[#F5FCFF]">
                northstar-labs/relay-platform
              </span>
            </div>
            <span className="font-mono text-[#36D8C4]">
              {selectedFile.role}
            </span>
          </div>

          <div className="grid grid-cols-1 divide-y divide-[#153D8A]/10 lg:grid-cols-12 lg:divide-x lg:divide-y-0">
            {/* Folder Tree */}
            <div className="bg-[#F5FCFF]/60 p-4 sm:p-5 lg:col-span-4">
              <div role="tree" aria-label="Sample repository folder tree" className="space-y-1">
                {REPO_TREE.map((folder) => {
                  const isOpen = Boolean(expandedFolders[folder.id]);
                  return (
                    <div key={folder.id} role="treeitem" aria-expanded={isOpen}>
                      <button
                        type="button"
                        onClick={() => toggleFolder(folder.id)}
                        className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm font-semibold text-[#07194D] hover:bg-[#EDF7FC] cursor-pointer"
                      >
                        {isOpen ? (
                          <ChevronDown className="h-4 w-4 text-[#153D8A]" aria-hidden="true" />
                        ) : (
                          <ChevronRight className="h-4 w-4 text-[#153D8A]" aria-hidden="true" />
                        )}
                        <Folder className="h-4 w-4 text-[#153D8A]" aria-hidden="true" />
                        <span className="font-mono text-xs">{folder.name}/</span>
                      </button>

                      {isOpen && folder.children && (
                        <div className="ml-4 mt-0.5 space-y-0.5 border-l border-[#153D8A]/12 pl-2.5">
                          {folder.children.map((file) => {
                            const active = file.id === selectedFile.id;
                            return (
                              <button
                                key={file.id}
                                type="button"
                                onClick={() => handleSelectFile(file)}
                                className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors cursor-pointer ${
                                  active
                                    ? 'bg-[#07194D] text-[#F5FCFF]'
                                    : 'text-[#07194D] hover:bg-[#EDF7FC]'
                                }`}
                              >
                                <span className="flex min-w-0 items-center gap-2">
                                  <FileCode2
                                    className={`h-3.5 w-3.5 shrink-0 ${
                                      active ? 'text-[#36D8C4]' : 'text-[#153D8A]'
                                    }`}
                                    aria-hidden="true"
                                  />
                                  <span className="truncate font-mono text-xs">{file.name}</span>
                                </span>
                                {file.entryPoint && (
                                  <span
                                    className={`shrink-0 text-[10px] font-semibold whitespace-nowrap ${
                                      active ? 'text-[#FFB84E]' : 'text-[#0F766E]'
                                    }`}
                                  >
                                    Entry
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Syntax-Highlighted Code Canvas + Compact Links */}
            <div className="flex flex-col lg:col-span-8">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#153D8A]/10 px-6 py-4">
                <h3 className="font-mono text-xs sm:text-sm font-semibold text-[#07194D] break-all">
                  {selectedFile.path}
                </h3>
                <p className="text-xs text-[#153D8A]/80">{selectedFile.summary}</p>
              </div>

              <div className="flex-1 overflow-x-auto bg-[#07194D] p-6">
                <pre className="font-mono text-xs sm:text-[13px] leading-6">
                  {codeLines.map((line, i) => (
                    <div key={i} className="flex gap-5">
                      <span
                        aria-hidden="true"
                        className="w-5 shrink-0 select-none text-right text-[#64C8EF]/40 tabular-nums"
                      >
                        {i + 1}
                      </span>
                      <code>
                        <HighlightedLine line={line} />
                      </code>
                    </div>
                  ))}
                </pre>
              </div>

              <div className="grid grid-cols-1 gap-4 bg-[#F5FCFF] px-6 py-4 sm:grid-cols-3">
                <div>
                  <p className="text-[11px] font-semibold text-[#153D8A]/70">Imports</p>
                  {selectedFile.dependencies && selectedFile.dependencies.length > 0 ? (
                    <div className="mt-1.5 flex flex-col items-start gap-1">
                      {selectedFile.dependencies.map((dep) => (
                        <button
                          key={dep}
                          type="button"
                          onClick={() => jumpToDependencyPath(dep)}
                          className="text-left font-mono text-xs text-[#07194D] underline underline-offset-4 hover:text-[#153D8A] break-all cursor-pointer"
                        >
                          {dep}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-1.5 font-mono text-xs text-[#153D8A]/65">Shared leaf module</p>
                  )}
                </div>

                <div>
                  <p className="text-[11px] font-semibold text-[#153D8A]/70">Contracts</p>
                  <ul className="mt-1.5 space-y-1 font-mono text-xs text-[#07194D]">
                    {selectedFile.apis?.map((api) => (
                      <li key={api}>{api}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <p className="text-[11px] font-semibold text-[#153D8A]/70">Connected To</p>
                  <p className="mt-1.5 text-xs font-medium text-[#07194D]">
                    {selectedFile.connectedModules?.join(' · ')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
