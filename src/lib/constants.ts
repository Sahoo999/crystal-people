import type { DemoSessionUser, Employee } from "@/types";

export const MANAGER_USER: DemoSessionUser = {
  role: "manager",
  name: "Sarah Chen",
  title: "Engineering & Operations Lead",
  department: "Leadership",
  avatarColor: "#0f172a",
};

export const SEED_EMPLOYEES: Employee[] = [
  { id: "emp-01", name: "Aarav Patel", email: "aarav.patel@crystalgroup.io", role: "Senior Full-Stack Engineer", department: "Engineering", manager_name: "Sarah Chen", avatar_color: "#0f766e" },
  { id: "emp-02", name: "Maya Lin", email: "maya.lin@crystalgroup.io", role: "Product Designer", department: "Design", manager_name: "Sarah Chen", avatar_color: "#0369a1" },
  { id: "emp-03", name: "Liam O'Connor", email: "liam.oconnor@crystalgroup.io", role: "Backend Engineer", department: "Engineering", manager_name: "Sarah Chen", avatar_color: "#4338ca" },
  { id: "emp-04", name: "Priya Nair", email: "priya.nair@crystalgroup.io", role: "Product Manager", department: "Product", manager_name: "Sarah Chen", avatar_color: "#7c2d12" },
  { id: "emp-05", name: "Noah Takahashi", email: "noah.takahashi@crystalgroup.io", role: "Frontend Engineer", department: "Engineering", manager_name: "Sarah Chen", avatar_color: "#047857" },
  { id: "emp-06", name: "Elena Rostova", email: "elena.rostova@crystalgroup.io", role: "QA & Release Lead", department: "Engineering", manager_name: "Sarah Chen", avatar_color: "#be123c" },
  { id: "emp-07", name: "Marcus Vance", email: "marcus.vance@crystalgroup.io", role: "Operations Specialist", department: "Operations", manager_name: "Sarah Chen", avatar_color: "#b45309" },
  { id: "emp-08", name: "Sofia Alvarez", email: "sofia.alvarez@crystalgroup.io", role: "Customer Success Lead", department: "Customer Success", manager_name: "Sarah Chen", avatar_color: "#0f766e" },
  { id: "emp-09", name: "Daniel Kim", email: "daniel.kim@crystalgroup.io", role: "Data Analyst", department: "Product", manager_name: "Sarah Chen", avatar_color: "#1d4ed8" },
  { id: "emp-10", name: "Hannah Brooks", email: "hannah.brooks@crystalgroup.io", role: "UX Researcher", department: "Design", manager_name: "Sarah Chen", avatar_color: "#6d28d9" },
  { id: "emp-11", name: "Rohan Mehta", email: "rohan.mehta@crystalgroup.io", role: "DevOps Engineer", department: "Engineering", manager_name: "Sarah Chen", avatar_color: "#0e7490" },
  { id: "emp-12", name: "Chloe Dubois", email: "chloe.dubois@crystalgroup.io", role: "Account Manager", department: "Customer Success", manager_name: "Sarah Chen", avatar_color: "#9f1239" },
  { id: "emp-13", name: "Ethan Wright", email: "ethan.wright@crystalgroup.io", role: "Junior Frontend Engineer", department: "Engineering", manager_name: "Sarah Chen", avatar_color: "#15803d" },
  { id: "emp-14", name: "Zara Hassan", email: "zara.hassan@crystalgroup.io", role: "People & Ops Coordinator", department: "Operations", manager_name: "Sarah Chen", avatar_color: "#a16207" },
  { id: "emp-15", name: "Lucas Bernard", email: "lucas.bernard@crystalgroup.io", role: "Solutions Engineer", department: "Customer Success", manager_name: "Sarah Chen", avatar_color: "#1e40af" },
  { id: "emp-16", name: "Ananya Rao", email: "ananya.rao@crystalgroup.io", role: "Mobile Engineer", department: "Engineering", manager_name: "Sarah Chen", avatar_color: "#0f766e" },
  { id: "emp-17", name: "Owen Gallagher", email: "owen.gallagher@crystalgroup.io", role: "Finance & Ops Analyst", department: "Operations", manager_name: "Sarah Chen", avatar_color: "#4d7c0f" },
  { id: "emp-18", name: "Nadia Kowalski", email: "nadia.kowalski@crystalgroup.io", role: "Brand & Visual Designer", department: "Design", manager_name: "Sarah Chen", avatar_color: "#7e22ce" },
  { id: "emp-19", name: "Tariq Al-Mansoor", email: "tariq.mansoor@crystalgroup.io", role: "Support Engineer", department: "Customer Success", manager_name: "Sarah Chen", avatar_color: "#0369a1" },
  { id: "emp-20", name: "Grace Liu", email: "grace.liu@crystalgroup.io", role: "Associate Product Manager", department: "Product", manager_name: "Sarah Chen", avatar_color: "#be185d" },
];

export const SCORE_DIMENSIONS = [
  {
    key: "output_quality" as const,
    label: "Output Quality",
    description: "Accuracy, thoroughness, and impact of delivered work",
  },
  {
    key: "attendance" as const,
    label: "Attendance",
    description: "Reliability, punctuality, and consistent sprint presence",
  },
  {
    key: "teamwork" as const,
    label: "Teamwork",
    description: "Collaboration, responsiveness, and cross-team support",
  },
];

export const SCORE_LABELS: Record<number, { short: string; tone: string }> = {
  1: { short: "Needs Immediate Support", tone: "text-rose-700 bg-rose-50 border-rose-200" },
  2: { short: "Below Expectations", tone: "text-amber-700 bg-amber-50 border-amber-200" },
  3: { short: "Meets Expectations", tone: "text-slate-700 bg-slate-100 border-slate-200" },
  4: { short: "Exceeds Expectations", tone: "text-teal-700 bg-teal-50 border-teal-200" },
  5: { short: "Exceptional", tone: "text-emerald-700 bg-emerald-50 border-emerald-200" },
};

export function getCurrentReviewMonth(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

export function getRecentReviewMonths(count = 4, anchor = new Date()): string[] {
  const months: string[] = [];
  for (let i = 0; i < count; i++) {
    const d = new Date(anchor.getFullYear(), anchor.getMonth() - i, 1);
    months.push(getCurrentReviewMonth(d));
  }
  return months;
}

export function formatMonthLabel(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  if (!y || !m) return ym;
  return new Date(y, m - 1, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
}

export function formatShortMonth(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  if (!y || !m) return ym;
  return new Date(y, m - 1, 1).toLocaleDateString("en-US", {
    month: "short",
    year: "2-digit",
  });
}

export function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function computeCompositeScore(
  outputQuality: number,
  attendance: number,
  teamwork: number
): number {
  return Number(((outputQuality + attendance + teamwork) / 3).toFixed(2));
}
