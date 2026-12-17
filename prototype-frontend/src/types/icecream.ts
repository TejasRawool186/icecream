export type SourceKind = 'document' | 'website' | 'repository';

export type IngestionStatus = 'queued' | 'parsing' | 'indexing' | 'indexed';

export interface IngestedSource {
  id: string;
  name: string;
  kind: SourceKind;
  detail: string;
  itemsCount: string;
  status: IngestionStatus;
  progress: number;
}

export type QuizActivityType =
  | 'multiple-choice'
  | 'true-false'
  | 'fill-blank'
  | 'single-word'
  | 'short-answer'
  | 'yes-no'
  | 'odd-one-out'
  | 'guess-answer';

export interface QuizQuestion {
  id: string;
  type: QuizActivityType;
  label: string;
  shortLabel: string;
  prompt: string;
  context: string;
  options?: string[];
  correctAnswer: string;
  acceptedAnswers?: string[];
  requiredKeywords?: string[];
  hint?: string;
  explanation: string;
  sourceRef: string;
}

export interface OrgNode {
  id: string;
  name: string;
  category: 'company' | 'department' | 'team' | 'role';
  parentId?: string;
  x: number;
  y: number;
  lead: string;
  summary: string;
  ownership: string[];
  collaboratesWith: string[];
}

export type ArchCategory =
  | 'product'
  | 'frontend'
  | 'backend'
  | 'database'
  | 'api'
  | 'external'
  | 'infrastructure';

export interface ArchNode {
  id: string;
  label: string;
  category: ArchCategory;
  x: number;
  y: number;
  w: number;
  h: number;
  summary: string;
  modulePath: string;
  ownerTeam: string;
  apiContract: string;
  dependencies: string[];
}

export interface ArchEdge {
  from: string;
  to: string;
  label: string;
}

export interface RepoFileNode {
  id: string;
  name: string;
  path: string;
  type: 'folder' | 'file';
  entryPoint?: boolean;
  children?: RepoFileNode[];
  role?: string;
  summary?: string;
  dependencies?: string[];
  apis?: string[];
  connectedModules?: string[];
  snippet?: string;
}

export interface JourneyStage {
  id: string;
  step: number;
  title: string;
  description: string;
  estimatedTime: string;
  linkedSection?: string;
  autoHint: string;
}
