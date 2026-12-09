export type UserRole = "manager" | "employee";

export interface Employee {
  id: string;
  name: string;
  email: string;
  role: string;
  department: string;
  manager_name: string;
  avatar_color: string;
  created_at?: string;
}

export interface Review {
  id: string;
  employee_id: string;
  employee_name: string;
  review_month: string; // YYYY-MM
  output_quality: number; // 1-5
  attendance: number; // 1-5
  teamwork: number; // 1-5
  score: number; // composite average 1.00 - 5.00
  comment: string;
  reviewer_name: string;
  created_at: string;
  updated_at?: string;
}

export interface DemoSessionUser {
  role: UserRole;
  name: string;
  title: string;
  department: string;
  employeeId?: string;
  avatarColor: string;
}

export interface ReviewAssistResponse {
  consistent: boolean;
  severity: "ok" | "warning" | "mismatch";
  consistencyNote: string;
  improvedComment: string;
  coachingTip: string;
  modelUsed?: string;
}

export interface TrendSummaryResponse {
  trajectory: "improving" | "steady" | "declining" | "insufficient_data";
  headline: string;
  summary: string;
  strengths: string[];
  watchouts: string[];
  actionPlan: string[];
  isLowScorer: boolean;
  modelUsed?: string;
}

export interface HRCopilotResponse {
  answer: string;
  highlights: string[];
  citedEmployees: string[];
  modelUsed?: string;
}
