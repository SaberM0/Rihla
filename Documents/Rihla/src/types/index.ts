export type Language = "ar" | "en" | "fr";

export type UserRole = "parent" | "student";

export interface Profile {
  id: string;
  role: UserRole;
  display_name: string;
  language: Language;
  grade_level: number | null;
  consent_verified: boolean;
  consent_method: string | null;
  consent_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface QuizAnswer {
  questionId: string;
  selected: number;
  correct: boolean;
  difficulty: number;
}

export interface Quiz {
  id: string;
  user_id: string;
  type: "diagnostic" | "practice";
  subject: string;
  score: number;
  total: number;
  ability_estimate: number;
  answers: QuizAnswer[];
  completed_at: string | null;
  created_at: string;
}

export interface ChatSession {
  id: string;
  user_id: string;
  title: string;
  subject: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  id: string;
  session_id: string;
  role: "user" | "assistant" | "system";
  content: string;
  moderated: boolean;
  flags: Record<string, unknown>;
  created_at: string;
}

export interface StudyGuide {
  id: string;
  user_id: string;
  session_id: string | null;
  title: string;
  summary: string;
  topics: string[];
  pdf_url: string | null;
  created_at: string;
}

export interface ChatTurn {
  role: "user" | "assistant" | "system";
  content: string;
}
