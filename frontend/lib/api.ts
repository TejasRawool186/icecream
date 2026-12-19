/**
 * ICECREAM API client.
 *
 * All requests go to the FastAPI backend at NEXT_PUBLIC_API_URL.
 * The JWT token is fetched fresh from Clerk before every request
 * to avoid expiry issues (Clerk dev tokens expire every ~60s).
 */

import { getFreshToken } from "@/lib/clerk-token";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("icecream_token");
}

function setToken(token: string): void {
  if (typeof window !== "undefined") {
    localStorage.setItem("icecream_token", token);
  }
}

function clearToken(): void {
  if (typeof window !== "undefined") {
    localStorage.removeItem("icecream_token");
  }
}

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "DELETE" | "PUT";
  body?: unknown;
  headers?: Record<string, string>;
}

export class ApiError extends Error {
  status: number;
  detail: string;

  constructor(status: number, detail: string) {
    super(detail);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }
}

async function request<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { method = "GET", body, headers = {} } = options;

  // Always try to get a fresh token from Clerk first,
  // fall back to localStorage if Clerk isn't available
  let token = await getFreshToken();
  if (!token) {
    token = getToken();
  }
  // Keep localStorage in sync
  if (token) {
    setToken(token);
  }

  const requestHeaders: Record<string, string> = {
    "Content-Type": "application/json",
    ...headers,
  };

  if (token) {
    requestHeaders["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: requestHeaders,
    body: body != null ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    let detail = "An unexpected error occurred.";
    try {
      const errorBody = await response.json();
      detail = errorBody?.detail ?? detail;
    } catch {
      // non-JSON error body
    }
    throw new ApiError(response.status, detail);
  }

  // 204 No Content
  if (response.status === 204) {
    return undefined as unknown as T;
  }

  return response.json() as Promise<T>;
}

// ─── Auth ──────────────────────────────────────────────────────────────────

export interface AuthTokenResponse {
  access_token: string;
  token_type: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  created_at: string;
}

export const auth = {
  async register(payload: {
    name: string;
    email: string;
    password: string;
  }): Promise<User> {
    return request<User>("/api/v1/auth/register", {
      method: "POST",
      body: payload,
    });
  },

  async login(payload: {
    email: string;
    password: string;
  }): Promise<AuthTokenResponse> {
    const data = await request<AuthTokenResponse>("/api/v1/auth/login", {
      method: "POST",
      body: payload,
    });
    setToken(data.access_token);
    return data;
  },

  async logout(): Promise<void> {
    clearToken();
  },

  async me(): Promise<User> {
    return request<User>("/api/v1/auth/me");
  },
};

// ─── Organizations ─────────────────────────────────────────────────────────

export interface Organization {
  id: string;
  name: string;
  description?: string;
  website?: string;
  created_at: string;
}

export const organizations = {
  async list(): Promise<Organization[]> {
    return request<Organization[]>("/api/v1/organizations");
  },

  async create(payload: {
    name: string;
    description?: string;
    website?: string;
  }): Promise<Organization> {
    return request<Organization>("/api/v1/organizations", {
      method: "POST",
      body: payload,
    });
  },

  async get(id: string): Promise<Organization> {
    return request<Organization>(`/api/v1/organizations/${id}`);
  },
};

// ─── Projects ──────────────────────────────────────────────────────────────

export interface Project {
  id: string;
  organization_id: string;
  name: string;
  description?: string;
  status: string;
  created_at: string;
}

export const projects = {
  async list(): Promise<Project[]> {
    return request<Project[]>("/api/v1/projects");
  },

  async create(payload: {
    organization_id: string;
    name: string;
    description?: string;
  }): Promise<Project> {
    return request<Project>("/api/v1/projects", {
      method: "POST",
      body: payload,
    });
  },

  async get(id: string): Promise<Project> {
    return request<Project>(`/api/v1/projects/${id}`);
  },

  async dashboard(id: string): Promise<DashboardStats> {
    return request<DashboardStats>(`/api/v1/projects/${id}/dashboard`);
  },
};

export interface DashboardStats {
  sources_total: number;
  sources_done: number;
  sources_processing: number;
  sources_error: number;
  chunks_total: number;
  quizzes_completed: number;
  xp_total: number;
  level: number;
  badges_count: number;
  recent_sources: Array<{
    id: string;
    source_name: string;
    source_type: Source["source_type"];
    status: Source["status"];
    stage: string;
    progress_pct: number;
    chunk_count: number;
    created_at: string;
  }>;
}

// ─── Sources ───────────────────────────────────────────────────────────────

export interface Source {
  id: string;
  project_id: string;
  source_type: "pdf" | "docx" | "markdown" | "txt" | "url" | "github";
  source_name: string;
  source_url?: string;
  status: "pending" | "processing" | "done" | "error";
  stage?: string;
  progress_pct?: number;
  stage_detail?: string;
  chunk_count?: number;
  error_message?: string;
  created_at: string;
  updated_at: string;
}

export interface PresignedUploadResponse {
  upload_url: string;
  source_id: string;
  storage_key: string;
}

export const sources = {
  async getUploadUrl(payload: {
    project_id: string;
    file_name: string;
    file_type: string;
    file_hash?: string;
  }): Promise<PresignedUploadResponse> {
    return request<PresignedUploadResponse>("/api/v1/sources/upload-url", {
      method: "POST",
      body: payload,
    });
  },

  async completeUpload(payload: {
    source_id: string;
  }): Promise<Source> {
    return request<Source>("/api/v1/sources/complete-upload", {
      method: "POST",
      body: payload,
    });
  },

  async addUrl(payload: {
    project_id: string;
    url: string;
  }): Promise<Source> {
    return request<Source>("/api/v1/sources/url", {
      method: "POST",
      body: payload,
    });
  },

  async list(projectId: string): Promise<Source[]> {
    return request<Source[]>(`/api/v1/sources?project_id=${projectId}`);
  },

  async process(sourceId: string): Promise<void> {
    return request<void>(`/api/v1/sources/${sourceId}/process`, {
      method: "POST",
    });
  },

  async get(sourceId: string): Promise<Source> {
    return request<Source>(`/api/v1/sources/${sourceId}`);
  },

  async retry(sourceId: string): Promise<Source> {
    return request<Source>(`/api/v1/sources/${sourceId}/retry`, {
      method: "POST",
    });
  },

  async reprocess(sourceId: string): Promise<Source> {
    return request<Source>(`/api/v1/sources/${sourceId}/reprocess`, {
      method: "POST",
    });
  },

  async delete(sourceId: string): Promise<void> {
    return request<void>(`/api/v1/sources/${sourceId}`, {
      method: "DELETE",
    });
  },

  async addGithub(payload: {
    project_id: string;
    repo_url: string;
  }): Promise<Source> {
    return request<Source>("/api/v1/sources/github", {
      method: "POST",
      body: payload,
    });
  },
};

export { setToken, clearToken, getToken };

// ─── Knowledge ─────────────────────────────────────────────────────────────

export interface Topic {
  id: string;
  project_id: string;
  name: string;
  description?: string;
  chunk_count: number;
  source_references: string[];
}

export interface KnowledgeEntity {
  id: string;
  project_id: string;
  entity_type: string;
  name: string;
  description?: string;
  source_reference?: string;
  confidence: number;
}

export interface KnowledgeChunk {
  id: string;
  document_id: string;
  content: string;
  heading?: string;
  page_number?: number;
  source_reference?: string;
  chunk_index: number;
  token_count?: number;
}

export interface SearchResult {
  chunk_id: string;
  source_id: string;
  snippet: string;
  heading?: string;
  source_reference?: string;
  rank?: number;
}

export interface SearchResponse {
  query: string;
  results: SearchResult[];
  total: number;
}

export const knowledge = {
  async listTopics(projectId: string): Promise<Topic[]> {
    return request<Topic[]>(`/api/v1/projects/${projectId}/topics`);
  },

  async listEntities(
    projectId: string,
    entityType?: string
  ): Promise<KnowledgeEntity[]> {
    const qs = entityType ? `?entity_type=${encodeURIComponent(entityType)}` : "";
    return request<KnowledgeEntity[]>(
      `/api/v1/projects/${projectId}/entities${qs}`
    );
  },

  async listChunks(
    projectId: string,
    offset = 0,
    limit = 20
  ): Promise<KnowledgeChunk[]> {
    return request<KnowledgeChunk[]>(
      `/api/v1/projects/${projectId}/knowledge?offset=${offset}&limit=${limit}`
    );
  },

  async search(
    projectId: string,
    query: string,
    limit = 10
  ): Promise<SearchResponse> {
    return request<SearchResponse>(
      `/api/v1/projects/${projectId}/search`,
      { method: "POST", body: { query, limit } }
    );
  },

  async listSourceChunks(
    sourceId: string,
    offset = 0,
    limit = 50
  ): Promise<KnowledgeChunk[]> {
    return request<KnowledgeChunk[]>(
      `/api/v1/sources/${sourceId}/chunks?offset=${offset}&limit=${limit}`
    );
  },
};

// ─── Quiz ───────────────────────────────────────────────────────────────────

export type QuizMode = "quick_quiz" | "standard_assessment" | "deep_assessment";

export interface SourceCitation {
  source_id?: string;
  source_type?: string;
  page?: number | null;
  section?: string;
  file_path?: string;
  commit_sha?: string;
  line_range?: string;
  evidence?: string;
}

export interface QuizQuestion {
  id: string;
  activity_type:
    | "multiple_choice"
    | "true_false"
    | "fill_blank"
    | "single_word"
    | "short_answer"
    | "yes_no"
    | "odd_one_out"
    | "guess_the_answer";
  question_text: string;
  options?: string[];
  correct_answer: string;
  explanation: string;
  source_reference: string;
  difficulty: string;
  topic?: string | null;
  sources?: SourceCitation[];
  evaluation_rubric?: Record<string, unknown>;
}

export interface Quiz {
  id: string;
  project_id: string;
  title: string;
  description?: string;
  difficulty: string;
  generation_mode?: string | null;
  sufficiency_note?: string | null;
  question_count: number;
  created_at: string;
}

export interface QuizDetail extends Quiz {
  questions: QuizQuestion[];
}

export interface GenerateQuizRequest {
  title?: string;
  mode?: QuizMode;
  difficulty?: "beginner" | "intermediate" | "advanced";
  question_count?: number;
  activity_types?: string[];
  topic_filter?: string;
  source_ids?: string[];
}

export const quizzes = {
  async generate(
    projectId: string,
    payload: GenerateQuizRequest
  ): Promise<QuizDetail> {
    return request<QuizDetail>(
      `/api/v1/projects/${projectId}/quizzes/generate`,
      { method: "POST", body: payload }
    );
  },

  async list(projectId: string): Promise<Quiz[]> {
    return request<Quiz[]>(`/api/v1/projects/${projectId}/quizzes`);
  },

  async get(quizId: string): Promise<QuizDetail> {
    return request<QuizDetail>(`/api/v1/quizzes/${quizId}`);
  },
};

// ─── Sessions ───────────────────────────────────────────────────────────────

export interface StartSessionResponse {
  session_id: string;
  quiz_id: string;
  quiz_title: string;
  total_questions: number;
  status: string;
  started_at: string;
}

export interface AnswerFeedback {
  question_id: string;
  activity_type: string;
  question_text: string;
  submitted_answer: string;
  correct_answer: string;
  is_correct: boolean;
  explanation: string;
  source_reference: string;
  evaluation_details?: Record<string, unknown>;
}

export interface SessionDetail {
  session_id: string;
  quiz_id: string;
  quiz_title: string;
  status: "in_progress" | "completed";
  score: number | null;
  total_questions: number;
  answered_questions: number;
  started_at: string;
  completed_at: string | null;
  responses: AnswerFeedback[];
}

export interface CompletionResult {
  session_id: string;
  quiz_title: string;
  status: string;
  score: number;
  total_questions: number;
  correct_answers: number;
  incorrect_answers: number;
  completed_at: string;
}

export interface LearningProgress {
  total_sessions: number;
  completed_sessions: number;
  average_score: number;
  total_questions_answered: number;
  correct_answers: number;
  recent_sessions: Array<{
    session_id: string;
    quiz_title: string;
    status: string;
    score: number | null;
    started_at: string;
  }>;
}

export const sessions = {
  async start(quizId: string): Promise<StartSessionResponse> {
    return request<StartSessionResponse>(`/api/v1/quizzes/${quizId}/sessions`, {
      method: "POST",
    });
  },

  async submitAnswer(
    sessionId: string,
    questionId: string,
    answer: string
  ): Promise<AnswerFeedback> {
    return request<AnswerFeedback>(`/api/v1/sessions/${sessionId}/answers`, {
      method: "POST",
      body: { question_id: questionId, submitted_answer: answer },
    });
  },

  async complete(sessionId: string): Promise<CompletionResult> {
    return request<CompletionResult>(
      `/api/v1/sessions/${sessionId}/complete`,
      { method: "POST" }
    );
  },

  async get(sessionId: string): Promise<SessionDetail> {
    return request<SessionDetail>(`/api/v1/sessions/${sessionId}`);
  },

  async getProgress(): Promise<LearningProgress> {
    return request<LearningProgress>("/api/v1/users/me/learning-progress");
  },
};

// ─── Explore ────────────────────────────────────────────────────────────────

export interface SourceSummary {
  id: string;
  source_type: string;
  source_name: string;
  status: string;
  chunk_count: number;
}

export interface ProjectOverview {
  project_id: string;
  project_name: string;
  description?: string;
  organization_name?: string;
  total_sources: number;
  processed_sources: number;
  total_chunks: number;
  total_entities: number;
  total_topics: number;
  sources: SourceSummary[];
}

export interface ExploreEntity {
  id: string;
  name: string;
  entity_type: string;
  description?: string;
  source_reference?: string;
  confidence: number;
}

export interface ArchitectureComponent {
  name: string;
  entity_type: string;
  source_reference?: string;
  is_inferred: boolean;
}

export interface ArchitectureSection {
  section: string;
  components: ArchitectureComponent[];
}

export interface ArchitectureData {
  project_id: string;
  sections: ArchitectureSection[];
  note: string;
}

export interface TechStackData {
  project_id: string;
  languages: ExploreEntity[];
  frameworks: ExploreEntity[];
  databases: ExploreEntity[];
  tools: ExploreEntity[];
  services: ExploreEntity[];
  technologies: ExploreEntity[];
  note: string;
}

export interface ApiEndpoint {
  endpoint: string;
  source_reference?: string;
}

export interface ApiExplorerData {
  project_id: string;
  endpoints: ApiEndpoint[];
  total: number;
  note: string;
}

export interface CodebaseData {
  project_id: string;
  repository_sources: SourceSummary[];
  file_structure_chunks: Array<{
    id: string;
    content: string;
    heading?: string;
    source_reference?: string;
  }>;
  note: string;
}

export interface SetupSection {
  heading: string;
  chunks: Array<{
    id: string;
    content: string;
    heading?: string;
    source_reference?: string;
  }>;
}

export interface SetupGuideData {
  project_id: string;
  sections: SetupSection[];
  note: string;
}

export const explore = {  async overview(projectId: string): Promise<ProjectOverview> {
    return request<ProjectOverview>(`/api/v1/projects/${projectId}/overview`);
  },
  async organization(projectId: string): Promise<Record<string, unknown>> {
    return request(`/api/v1/projects/${projectId}/organization`);
  },
  async architecture(projectId: string): Promise<ArchitectureData> {
    return request<ArchitectureData>(`/api/v1/projects/${projectId}/architecture`);
  },
  async techStack(projectId: string): Promise<TechStackData> {
    return request<TechStackData>(`/api/v1/projects/${projectId}/tech-stack`);
  },
  async apiExplorer(projectId: string): Promise<ApiExplorerData> {
    return request<ApiExplorerData>(`/api/v1/projects/${projectId}/api-explorer`);
  },
  async codebase(projectId: string): Promise<CodebaseData> {
    return request<CodebaseData>(`/api/v1/projects/${projectId}/codebase`);
  },
  async setupGuide(projectId: string): Promise<SetupGuideData> {
    return request<SetupGuideData>(`/api/v1/projects/${projectId}/setup-guide`);
  },
};

// ─── Onboarding ─────────────────────────────────────────────────────────────

export interface JourneyStage {
  id: string;
  title: string;
  description: string;
  href: string;
  status: "locked" | "available" | "completed";
  is_current: boolean;
}

export interface Journey {
  id: string;
  project_id: string;
  name: string;
  target_role: string;
  total_stages: number;
  completed_stages: number;
  progress_percentage: number;
  stages: JourneyStage[];
}

export interface AchievementBadge {
  id: string;
  label: string;
  description: string;
  criteria?: string;
  category?: "Ingestion" | "Quizzes" | "Mastery" | "Streaks" | "Exploration" | string;
  tier?: "Bronze" | "Silver" | "Gold" | "Platinum" | "Mythic" | string;
  xp_bonus?: number;
  icon: string;
  color: string;
  inspiration?: string;
  unlocked?: boolean;
  progress?: {
    current: number;
    target: number;
  };
}

export interface XPSummary {
  total_xp: number;
  level: number;
  level_label: string;
  streak_days: number;
  badges: AchievementBadge[];
  all_badges?: AchievementBadge[];
}

export const onboarding = {
  async listJourneys(projectId: string): Promise<Journey[]> {
    return request<Journey[]>(`/api/v1/projects/${projectId}/journeys`);
  },

  async createJourney(
    projectId: string,
    payload: { name?: string; target_role?: string }
  ): Promise<Journey> {
    return request<Journey>(`/api/v1/projects/${projectId}/journeys`, {
      method: "POST",
      body: payload,
    });
  },

  async getJourney(journeyId: string): Promise<Journey> {
    return request<Journey>(`/api/v1/journeys/${journeyId}`);
  },

  async markStageComplete(
    journeyId: string,
    stageId: string
  ): Promise<Journey> {
    return request<Journey>(`/api/v1/journeys/${journeyId}/progress`, {
      method: "POST",
      body: { stage_id: stageId },
    });
  },

  async getXP(projectId: string): Promise<XPSummary> {
    return request<XPSummary>(`/api/v1/projects/${projectId}/xp`);
  },
};
