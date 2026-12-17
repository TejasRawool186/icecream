// ─── Core domain types shared across the frontend ──────────────────────────

export interface User {
  id: string;
  name: string;
  email: string;
  created_at: string;
}

export interface Organization {
  id: string;
  name: string;
  description?: string;
  website?: string;
  created_at: string;
}

export interface Project {
  id: string;
  organization_id: string;
  name: string;
  description?: string;
  status: "active" | "archived";
  created_at: string;
}

export type SourceType =
  | "pdf"
  | "docx"
  | "markdown"
  | "txt"
  | "url"
  | "github";

export type SourceStatus =
  | "pending"
  | "processing"
  | "done"
  | "error";

export interface Source {
  id: string;
  project_id: string;
  source_type: SourceType;
  source_name: string;
  source_url?: string;
  status: SourceStatus;
  created_at: string;
  updated_at: string;
}

export type ActivityType =
  | "multiple_choice"
  | "true_false"
  | "fill_blank"
  | "single_word"
  | "short_answer"
  | "yes_no"
  | "odd_one_out"
  | "guess_the_answer";

export type Difficulty = "beginner" | "intermediate" | "advanced";

export interface QuizQuestion {
  id: string;
  quiz_id: string;
  activity_type: ActivityType;
  question_text: string;
  options?: string[];
  correct_answer: string | string[];
  explanation: string;
  source_reference: string;
  difficulty: Difficulty;
}

export interface Quiz {
  id: string;
  project_id: string;
  title: string;
  description?: string;
  difficulty: Difficulty;
  question_count: number;
  created_at: string;
}

export interface LearningSession {
  id: string;
  quiz_id: string;
  status: "in_progress" | "completed";
  score?: number;
  started_at: string;
  completed_at?: string;
}

export interface OnboardingStage {
  id: string;
  title: string;
  description: string;
  status: "locked" | "available" | "in_progress" | "completed";
  progress_percentage: number;
}
