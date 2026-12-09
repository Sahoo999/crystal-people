"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Bot,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Loader2,
  Search,
  Send,
  Sparkles,
  TrendingUp,
  Users,
  Wand2,
} from "lucide-react";
import {
  computeCompositeScore,
  formatMonthLabel,
  getCurrentReviewMonth,
  getInitials,
  getRecentReviewMonths,
  SCORE_DIMENSIONS,
  SCORE_LABELS,
} from "@/lib/constants";
import type {
  Employee,
  HRCopilotResponse,
  Review,
  ReviewAssistResponse,
} from "@/types";
import { ScoreTrendChart } from "./ScoreTrendChart";
import { TrendInsightsCard } from "./TrendInsightsCard";

interface ManagerDashboardProps {
  employees: Employee[];
  reviews: Review[];
  managerName: string;
  onReviewSaved: (review: Review) => void;
  onInspectEmployeeView: (emp: Employee) => void;
}

type RosterFilter = "all" | "pending" | "reviewed" | "needs_support";
type RightTab = "checkin" | "copilot" | "trend";

const COPILOT_SUGGESTIONS = [
  "Who hasn't been reviewed this month?",
  "Who needs coaching or has declining scores?",
  "Compare Output Quality vs Teamwork across departments",
  "Who are our top performers over the last 3 months?",
];

export function ManagerDashboard({
  employees,
  reviews,
  managerName,
  onReviewSaved,
  onInspectEmployeeView,
}: ManagerDashboardProps) {
  const recentMonths = useMemo(() => getRecentReviewMonths(4), []);
  const currentMonth = recentMonths[0] ?? getCurrentReviewMonth();

  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<RosterFilter>("all");
  const [selectedEmpId, setSelectedEmpId] = useState<string>(
    employees[0]?.id ?? ""
  );
  const [rightTab, setRightTab] = useState<RightTab>("checkin");

  // Form states
  const [outputQuality, setOutputQuality] = useState(4);
  const [attendance, setAttendance] = useState(4);
  const [teamwork, setTeamwork] = useState(4);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitBanner, setSubmitBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // AI Review Assist states
  const [assisting, setAssisting] = useState(false);
  const [assistResult, setAssistResult] = useState<ReviewAssistResponse | null>(
    null
  );
  const [assistError, setAssistError] = useState<string | null>(null);

  // HR Copilot states
  const [copilotQuestion, setCopilotQuestion] = useState("");
  const [copilotLoading, setCopilotLoading] = useState(false);
  const [copilotResult, setCopilotResult] =
    useState<HRCopilotResponse | null>(null);
  const [copilotError, setCopilotError] = useState<string | null>(null);

  const reviewsByEmp = useMemo(() => {
    const map = new Map<string, Review[]>();
    for (const r of reviews) {
      const list = map.get(r.employee_id) ?? [];
      list.push(r);
      map.set(r.employee_id, list);
    }
    for (const [, list] of map) {
      list.sort((a, b) => b.review_month.localeCompare(a.review_month));
    }
    return map;
  }, [reviews]);

  const selectedEmployee = useMemo(
    () => employees.find((e) => e.id === selectedEmpId) ?? employees[0],
    [employees, selectedEmpId]
  );

  const selectedEmployeeReviews = useMemo(
    () => (selectedEmployee ? reviewsByEmp.get(selectedEmployee.id) ?? [] : []),
    [reviewsByEmp, selectedEmployee]
  );

  const existingMonthReview = useMemo(
    () =>
      selectedEmployeeReviews.find((r) => r.review_month === selectedMonth) ??
      null,
    [selectedEmployeeReviews, selectedMonth]
  );

  // Populate form when switching selected employee or month
  useEffect(() => {
    if (existingMonthReview) {
      setOutputQuality(existingMonthReview.output_quality);
      setAttendance(existingMonthReview.attendance);
      setTeamwork(existingMonthReview.teamwork);
      setComment(existingMonthReview.comment);
    } else {
      setOutputQuality(4);
      setAttendance(4);
      setTeamwork(4);
      setComment("");
    }
    setAssistResult(null);
    setAssistError(null);
    setSubmitBanner(null);
  }, [selectedEmpId, selectedMonth, existingMonthReview]);

  // Metrics for selectedMonth
  const stats = useMemo(() => {
    let reviewedCount = 0;
    let needsSupportCount = 0;
    const monthScores: number[] = [];

    for (const emp of employees) {
      const empRevs = reviewsByEmp.get(emp.id) ?? [];
      const monthRev = empRevs.find((r) => r.review_month === selectedMonth);
      const latest = empRevs[0];
      if (monthRev) {
        reviewedCount++;
        monthScores.push(Number(monthRev.score));
      }
      if (
        latest &&
        (Number(latest.score) <= 3.2 ||
          latest.output_quality <= 2 ||
          latest.attendance <= 2 ||
          latest.teamwork <= 2)
      ) {
        needsSupportCount++;
      }
    }

    const avg =
      monthScores.length > 0
        ? (
            monthScores.reduce((a, b) => a + b, 0) / monthScores.length
          ).toFixed(2)
        : "—";

    return {
      total: employees.length,
      reviewedCount,
      pendingCount: employees.length - reviewedCount,
      teamAvg: avg,
      needsSupportCount,
    };
  }, [employees, reviewsByEmp, selectedMonth]);

  const filteredEmployees = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((emp) => {
      const empRevs = reviewsByEmp.get(emp.id) ?? [];
      const monthRev = empRevs.find((r) => r.review_month === selectedMonth);
      const latest = empRevs[0];

      if (q) {
        const hit =
          emp.name.toLowerCase().includes(q) ||
          emp.role.toLowerCase().includes(q) ||
          emp.department.toLowerCase().includes(q);
        if (!hit) return false;
      }

      if (filter === "pending" && monthRev) return false;
      if (filter === "reviewed" && !monthRev) return false;
      if (filter === "needs_support") {
        const low =
          latest &&
          (Number(latest.score) <= 3.2 ||
            latest.output_quality <= 2 ||
            latest.attendance <= 2 ||
            latest.teamwork <= 2);
        if (!low) return false;
      }
      return true;
    });
  }, [employees, reviewsByEmp, selectedMonth, search, filter]);

  const draftComposite = computeCompositeScore(
    outputQuality,
    attendance,
    teamwork
  );

  async function handleAiReviewAssist() {
    if (!selectedEmployee) return;
    setAssisting(true);
    setAssistError(null);
    try {
      const recentContext = selectedEmployeeReviews
        .slice(0, 2)
        .map(
          (r) =>
            `${r.review_month}: ${r.score}/5 — "${r.comment}"`
        )
        .join("\n");

      const res = await fetch("/api/ai/review-assist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employeeName: selectedEmployee.name,
          employeeRole: selectedEmployee.role,
          department: selectedEmployee.department,
          outputQuality,
          attendance,
          teamwork,
          comment,
          recentContext,
        }),
      });
      const json = (await res.json()) as ReviewAssistResponse & {
        error?: string;
      };
      if (!res.ok) {
        throw new Error(json.error || "AI review check failed.");
      }
      setAssistResult(json);
    } catch (err) {
      setAssistError(
        err instanceof Error ? err.message : "AI review check failed."
      );
    } finally {
      setAssisting(false);
    }
  }

  async function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedEmployee) return;
    setSubmitting(true);
    setSubmitBanner(null);

    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employee_id: selectedEmployee.id,
          review_month: selectedMonth,
          output_quality: outputQuality,
          attendance,
          teamwork,
          comment,
          reviewer_name: managerName,
        }),
      });
      const json = (await res.json()) as { review?: Review; error?: string };
      if (!res.ok || !json.review) {
        throw new Error(json.error || "Failed to save review to Supabase.");
      }
      onReviewSaved(json.review);
      setSubmitBanner({
        type: "success",
        text: `Saved ${formatMonthLabel(selectedMonth)} check-in for ${selectedEmployee.name} to Supabase.`,
      });
    } catch (err) {
      setSubmitBanner({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to save review.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function askCopilot(questionOverride?: string) {
    const q = (questionOverride ?? copilotQuestion).trim();
    if (!q) return;
    if (questionOverride) setCopilotQuestion(questionOverride);
    setCopilotLoading(true);
    setCopilotError(null);

    try {
      const res = await fetch("/api/ai/hr-copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: q,
          currentMonth: selectedMonth,
        }),
      });
      const json = (await res.json()) as HRCopilotResponse & { error?: string };
      if (!res.ok) {
        throw new Error(json.error || "HR Copilot query failed.");
      }
      setCopilotResult(json);
    } catch (err) {
      setCopilotError(
        err instanceof Error ? err.message : "HR Copilot query failed."
      );
    } finally {
      setCopilotLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Top KPI Strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Team Size</span>
            <Users className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-1.5 text-2xl font-bold text-slate-900">
            {stats.total}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">Crystal Group team</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Reviewed ({formatMonthLabel(selectedMonth).split(" ")[0]})</span>
            <ClipboardCheck className="h-4 w-4 text-teal-600" />
          </div>
          <p className="mt-1.5 text-2xl font-bold text-teal-700">
            {stats.reviewedCount}{" "}
            <span className="text-sm font-medium text-slate-400">
              / {stats.total}
            </span>
          </p>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-teal-600 transition-all"
              style={{
                width: `${
                  stats.total ? (stats.reviewedCount / stats.total) * 100 : 0
                }%`,
              }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Pending Check-In</span>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-1.5 text-2xl font-bold text-amber-700">
            {stats.pendingCount}
          </p>
          <button
            type="button"
            onClick={() => setFilter("pending")}
            className="mt-0.5 text-[11px] font-semibold text-teal-700 hover:underline"
          >
            Filter pending →
          </button>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Month Avg Score</span>
            <TrendingUp className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-1.5 text-2xl font-bold text-slate-900">
            {stats.teamAvg}
            <span className="text-xs font-normal text-slate-400"> / 5</span>
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Across completed check-ins
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Coaching Focus</span>
            <AlertTriangle className="h-4 w-4 text-rose-500" />
          </div>
          <p className="mt-1.5 text-2xl font-bold text-rose-700">
            {stats.needsSupportCount}
          </p>
          <button
            type="button"
            onClick={() => setFilter("needs_support")}
            className="mt-0.5 text-[11px] font-semibold text-rose-700 hover:underline"
          >
            View low scorers →
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: 20-Employee Roster */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Team Monthly Check-Ins
              </h2>
              <p className="text-xs text-slate-500">
                Select any team member to score, edit, or inspect their 3-month trend
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-slate-400" />
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                aria-label="Review Month"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-teal-500 focus:bg-white focus:outline-none"
              >
                {recentMonths.map((m) => (
                  <option key={m} value={m}>
                    {formatMonthLabel(m)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Search & Filter bar */}
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search employee, role, or department…"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pr-3 pl-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "all", label: `All (${employees.length})` },
                  { id: "pending", label: `Pending (${stats.pendingCount})` },
                  { id: "reviewed", label: `Done (${stats.reviewedCount})` },
                  {
                    id: "needs_support",
                    label: `Support (${stats.needsSupportCount})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                    filter === tab.id
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Employee Rows */}
          <div className="mt-4 divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200/80">
            {filteredEmployees.map((emp) => {
              const empRevs = reviewsByEmp.get(emp.id) ?? [];
              const monthRev = empRevs.find(
                (r) => r.review_month === selectedMonth
              );
              const latest = empRevs[0];
              const isSelected = selectedEmployee?.id === emp.id;

              return (
                <div
                  key={emp.id}
                  onClick={() => setSelectedEmpId(emp.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedEmpId(emp.id);
                    }
                  }}
                  className={`flex cursor-pointer flex-wrap items-center justify-between gap-3 px-4 py-3 transition ${
                    isSelected
                      ? "bg-teal-50/70 ring-1 ring-inset ring-teal-300"
                      : "bg-white hover:bg-slate-50"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                      style={{ backgroundColor: emp.avatar_color }}
                    >
                      {getInitials(emp.name)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {emp.name}
                        </p>
                        <span className="hidden rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 sm:inline">
                          {emp.department}
                        </span>
                      </div>
                      <p className="truncate text-xs text-slate-500">
                        {emp.role}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    {monthRev ? (
                      <div className="text-right">
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3 w-3" />
                          {Number(monthRev.score).toFixed(2)} / 5
                        </span>
                        <p className="mt-0.5 text-[10px] text-slate-400">
                          OQ {monthRev.output_quality} · ATT {monthRev.attendance} · TW{" "}
                          {monthRev.teamwork}
                        </p>
                      </div>
                    ) : (
                      <div className="text-right">
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
                          <Clock className="h-3 w-3" />
                          Pending
                        </span>
                        <p className="mt-0.5 text-[10px] text-slate-400">
                          {latest
                            ? `Last: ${Number(latest.score).toFixed(1)} (${latest.review_month})`
                            : "No prior reviews"}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {filteredEmployees.length === 0 && (
              <div className="bg-white py-10 text-center text-xs text-slate-500">
                No employees match the current filter.
              </div>
            )}
          </div>
        </div>

        {/* Right: Tabbed Check-In + AI Copilot + 3-Month Trend */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs">
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { id: "checkin", label: "Check-In Form", Icon: ClipboardCheck },
                  { id: "copilot", label: "AI HR Copilot", Icon: Bot },
                  { id: "trend", label: "3-Mo Trend", Icon: TrendingUp },
                ] as const
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setRightTab(id)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition ${
                    rightTab === id
                      ? "bg-slate-900 text-white shadow-xs"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              ))}
            </div>
          </div>

          {rightTab === "checkin" && selectedEmployee && (
            <form
              onSubmit={handleSubmitReview}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-5"
            >
              {/* Employee Header */}
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                    style={{ backgroundColor: selectedEmployee.avatar_color }}
                  >
                    {getInitials(selectedEmployee.name)}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      {selectedEmployee.name}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {selectedEmployee.role} · {formatMonthLabel(selectedMonth)}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onInspectEmployeeView(selectedEmployee)}
                  className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                  Preview Employee View
                </button>
              </div>

              {existingMonthReview && (
                <div className="rounded-xl border border-teal-200 bg-teal-50/70 px-3 py-2 text-xs text-teal-800">
                  Editing existing {formatMonthLabel(selectedMonth)} check-in
                  (currently {Number(existingMonthReview.score).toFixed(2)}/5).
                </div>
              )}

              {/* 3 Dimension Scorers */}
              <div className="space-y-4">
                {SCORE_DIMENSIONS.map((dim) => {
                  const val =
                    dim.key === "output_quality"
                      ? outputQuality
                      : dim.key === "attendance"
                      ? attendance
                      : teamwork;
                  const setter =
                    dim.key === "output_quality"
                      ? setOutputQuality
                      : dim.key === "attendance"
                      ? setAttendance
                      : setTeamwork;
                  const labelMeta = SCORE_LABELS[val] ?? SCORE_LABELS[3];

                  return (
                    <div key={dim.key} className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <div>
                          <label className="text-xs font-semibold text-slate-800">
                            {dim.label}
                          </label>
                          <p className="text-[11px] text-slate-400">
                            {dim.description}
                          </p>
                        </div>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${labelMeta.tone}`}
                        >
                          {val}/5 · {labelMeta.short}
                        </span>
                      </div>

                      <div className="grid grid-cols-5 gap-1.5">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => setter(n)}
                            className={`rounded-xl border py-2 text-xs font-bold transition ${
                              val === n
                                ? "border-slate-900 bg-slate-900 text-white shadow-xs"
                                : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-white"
                            }`}
                          >
                            {n}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Composite Readout */}
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs">
                <span className="font-medium text-slate-600">
                  Calculated Monthly Composite
                </span>
                <span className="text-sm font-bold text-slate-900">
                  {draftComposite.toFixed(2)} / 5.00
                </span>
              </div>

              {/* Written Comment + AI Coach */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="review-comment"
                    className="text-xs font-semibold text-slate-800"
                  >
                    Written Review Comment
                  </label>
                  <button
                    type="button"
                    onClick={() => void handleAiReviewAssist()}
                    disabled={assisting || comment.trim().length < 3}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-800 transition hover:bg-teal-100 disabled:opacity-50"
                  >
                    {assisting ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Wand2 className="h-3 w-3" />
                    )}
                    AI Check &amp; Sharpen
                  </button>
                </div>

                <textarea
                  id="review-comment"
                  rows={4}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Write specific examples of output, attendance/reliability, and teamwork…"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none"
                />
              </div>

              {/* AI Consistency + Feedback Coach Result */}
              {assistError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                  {assistError}
                </div>
              )}

              {assistResult && (
                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
                  <div
                    className={`flex items-start gap-2 rounded-lg border p-2.5 text-xs ${
                      assistResult.severity === "mismatch"
                        ? "border-rose-200 bg-rose-50 text-rose-800"
                        : assistResult.severity === "warning"
                        ? "border-amber-200 bg-amber-50 text-amber-800"
                        : "border-emerald-200 bg-emerald-50 text-emerald-800"
                    }`}
                  >
                    {assistResult.severity === "ok" ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    ) : (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    )}
                    <div>
                      <p className="font-semibold">
                        {assistResult.severity === "mismatch"
                          ? "Score vs. Comment Mismatch Detected"
                          : assistResult.severity === "warning"
                          ? "Feedback Clarity Suggestion"
                          : "Scores & Comment Align"}
                      </p>
                      <p className="mt-0.5 leading-relaxed">
                        {assistResult.consistencyNote}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        AI-Sharpened Feedback
                      </span>
                      <button
                        type="button"
                        onClick={() => setComment(assistResult.improvedComment)}
                        className="rounded-md bg-slate-900 px-2 py-1 text-[11px] font-semibold text-white hover:bg-slate-800"
                      >
                        Apply Suggestion
                      </button>
                    </div>
                    <p className="rounded-lg border border-slate-200 bg-white p-2.5 text-xs leading-relaxed text-slate-700">
                      {assistResult.improvedComment}
                    </p>
                    {assistResult.coachingTip && (
                      <p className="text-[11px] text-slate-500">
                        <span className="font-semibold text-slate-700">
                          Coaching tip:
                        </span>{" "}
                        {assistResult.coachingTip}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {submitBanner && (
                <div
                  className={`rounded-xl border p-3 text-xs font-medium ${
                    submitBanner.type === "success"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-rose-200 bg-rose-50 text-rose-700"
                  }`}
                >
                  {submitBanner.text}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || comment.trim().length < 5}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ClipboardCheck className="h-4 w-4" />
                )}
                {existingMonthReview
                  ? "Update Monthly Review"
                  : "Submit Monthly Review"}
              </button>
            </form>
          )}

          {rightTab === "copilot" && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Plain-English HR Copilot
                  </h3>
                  <p className="text-xs text-slate-500">
                    Queries live Supabase rows for all 20 employees
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {COPILOT_SUGGESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void askCopilot(q)}
                    disabled={copilotLoading}
                    className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-left text-[11px] font-medium text-slate-700 transition hover:border-teal-300 hover:bg-teal-50"
                  >
                    {q}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void askCopilot();
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={copilotQuestion}
                  onChange={(e) => setCopilotQuestion(e.target.value)}
                  placeholder="Ask e.g. Who hasn't been reviewed this month?"
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={copilotLoading || copilotQuestion.trim().length < 3}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {copilotLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  Ask
                </button>
              </form>

              {copilotError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                  {copilotError}
                </div>
              )}

              {copilotResult && (
                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="whitespace-pre-line text-xs leading-relaxed text-slate-800">
                    {copilotResult.answer}
                  </div>

                  {copilotResult.highlights.length > 0 && (
                    <div className="border-t border-slate-200/80 pt-2.5">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        Key Takeaways
                      </p>
                      <ul className="mt-1.5 space-y-1 text-xs text-slate-700">
                        {copilotResult.highlights.map((h, i) => (
                          <li key={i} className="flex items-start gap-1.5">
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-600" />
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {copilotResult.citedEmployees.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 border-t border-slate-200/80 pt-2.5">
                      {copilotResult.citedEmployees.map((name) => {
                        const match = employees.find(
                          (e) => e.name.toLowerCase() === name.toLowerCase()
                        );
                        return (
                          <button
                            key={name}
                            type="button"
                            onClick={() => {
                              if (match) {
                                setSelectedEmpId(match.id);
                                setRightTab("checkin");
                              }
                            }}
                            className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:border-teal-400"
                          >
                            {name}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {rightTab === "trend" && selectedEmployee && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      {selectedEmployee.name}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {selectedEmployee.role} · {selectedEmployeeReviews.length}{" "}
                      check-ins
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRightTab("checkin")}
                    className="rounded-lg bg-teal-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
                  >
                    Score Month
                  </button>
                </div>
                <ScoreTrendChart reviews={selectedEmployeeReviews} />
              </div>

              <TrendInsightsCard
                employee={selectedEmployee}
                reviews={selectedEmployeeReviews}
                compact
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
