"use client";

import { Calendar, MessageSquareQuote, Star } from "lucide-react";
import {
  formatMonthLabel,
  getInitials,
  SCORE_DIMENSIONS,
  SCORE_LABELS,
} from "@/lib/constants";
import type { Employee, Review } from "@/types";
import { ScoreTrendChart } from "./ScoreTrendChart";
import { TrendInsightsCard } from "./TrendInsightsCard";

interface EmployeeDashboardProps {
  employee: Employee;
  reviews: Review[];
}

function getScoreBadgeTone(score: number): string {
  if (score >= 4.5) return "bg-emerald-50 text-emerald-700 border-emerald-200";
  if (score >= 3.7) return "bg-teal-50 text-teal-700 border-teal-200";
  if (score >= 3.0) return "bg-amber-50 text-amber-700 border-amber-200";
  return "bg-rose-50 text-rose-700 border-rose-200";
}

export function EmployeeDashboard({
  employee,
  reviews,
}: EmployeeDashboardProps) {
  const orderedDesc = [...reviews].sort((a, b) =>
    b.review_month.localeCompare(a.review_month)
  );
  const latest = orderedDesc[0] ?? null;

  const avgComposite =
    orderedDesc.length > 0
      ? orderedDesc.reduce((sum, r) => sum + Number(r.score), 0) /
        orderedDesc.length
      : null;

  const avgByDimension = SCORE_DIMENSIONS.map((dim) => {
    const avg =
      orderedDesc.length > 0
        ? orderedDesc.reduce((sum, r) => sum + r[dim.key], 0) / orderedDesc.length
        : null;
    return { ...dim, avg };
  });

  return (
    <div className="space-y-6">
      {/* Personal Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div className="flex items-center gap-4">
            <div
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-lg font-bold text-white shadow-xs"
              style={{ backgroundColor: employee.avatar_color }}
            >
              {getInitials(employee.name)}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-slate-900">
                  {employee.name}
                </h1>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                  {employee.department}
                </span>
              </div>
              <p className="text-sm text-slate-600">
                {employee.role} · Manager: {employee.manager_name}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5">
              <p className="text-[11px] font-medium text-slate-500">Latest Score</p>
              <p className="mt-0.5 text-lg font-bold text-slate-900">
                {latest ? `${Number(latest.score).toFixed(2)}` : "—"}
                <span className="text-xs font-normal text-slate-400"> / 5</span>
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5">
              <p className="text-[11px] font-medium text-slate-500">Overall Avg</p>
              <p className="mt-0.5 text-lg font-bold text-slate-900">
                {avgComposite !== null ? avgComposite.toFixed(2) : "—"}
                <span className="text-xs font-normal text-slate-400"> / 5</span>
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5">
              <p className="text-[11px] font-medium text-slate-500">Check-Ins</p>
              <p className="mt-0.5 text-lg font-bold text-slate-900">
                {orderedDesc.length}
              </p>
            </div>
          </div>
        </div>

        {/* Dimension averages */}
        <div className="mt-5 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-3">
          {avgByDimension.map((dim) => (
            <div
              key={dim.key}
              className="flex items-center justify-between rounded-xl bg-slate-50/80 px-3.5 py-2.5"
            >
              <div>
                <p className="text-xs font-semibold text-slate-700">{dim.label}</p>
                <p className="text-[11px] text-slate-500">Multi-month average</p>
              </div>
              <span className="text-sm font-bold text-slate-900">
                {dim.avg !== null ? `${dim.avg.toFixed(1)} / 5` : "—"}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Chart + AI Trend Summary */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-6">
          <ScoreTrendChart reviews={orderedDesc} />
        </div>
        <div className="lg:col-span-6">
          <TrendInsightsCard employee={employee} reviews={orderedDesc} />
        </div>
      </div>

      {/* Clean Feedback Timeline */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Monthly Check-In &amp; Feedback Timeline
            </h2>
            <p className="text-xs text-slate-500">
              Chronological record of scores and manager feedback stored in Supabase
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
            {orderedDesc.length} {orderedDesc.length === 1 ? "review" : "reviews"}
          </span>
        </div>

        {orderedDesc.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            No monthly check-ins have been submitted for {employee.name} yet.
          </div>
        ) : (
          <div className="relative mt-6 space-y-6 before:absolute before:top-2 before:bottom-2 before:left-4 before:w-px before:bg-slate-200">
            {orderedDesc.map((rev, idx) => {
              const recordedAt = new Date(rev.created_at).toLocaleDateString(
                "en-US",
                {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                }
              );
              return (
                <div key={rev.id} className="relative pl-11">
                  <div
                    className={`absolute top-1.5 left-2.5 flex h-3.5 w-3.5 items-center justify-center rounded-full ring-4 ring-white ${
                      idx === 0 ? "bg-teal-600" : "bg-slate-300"
                    }`}
                  />

                  <div className="rounded-2xl border border-slate-200/90 bg-slate-50/50 p-5 transition hover:border-slate-300 hover:bg-white">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900">
                            <Calendar className="h-4 w-4 text-teal-700" />
                            {formatMonthLabel(rev.review_month)}
                          </span>
                          {idx === 0 && (
                            <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-700 ring-1 ring-teal-200">
                              Latest
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Reviewed by {rev.reviewer_name} · Logged {recordedAt}
                        </p>
                      </div>

                      <div
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${getScoreBadgeTone(
                          Number(rev.score)
                        )}`}
                      >
                        <Star className="h-3.5 w-3.5 fill-current" />
                        {Number(rev.score).toFixed(2)} / 5
                      </div>
                    </div>

                    {/* 3 Score Dimensions */}
                    <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
                      {SCORE_DIMENSIONS.map((dim) => {
                        const val = rev[dim.key];
                        const meta = SCORE_LABELS[val] ?? SCORE_LABELS[3];
                        return (
                          <div
                            key={dim.key}
                            className="rounded-xl border border-slate-200/80 bg-white px-3 py-2.5"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-medium text-slate-600">
                                {dim.label}
                              </span>
                              <span className="text-sm font-bold text-slate-900">
                                {val}/5
                              </span>
                            </div>
                            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                              <div
                                className="h-full rounded-full bg-teal-600"
                                style={{ width: `${(val / 5) * 100}%` }}
                              />
                            </div>
                            <p className="mt-1 text-[10px] font-medium text-slate-500">
                              {meta.short}
                            </p>
                          </div>
                        );
                      })}
                    </div>

                    {/* Manager Comment */}
                    <div className="mt-4 rounded-xl border border-slate-200/70 bg-white p-3.5">
                      <div className="flex items-start gap-2.5">
                        <MessageSquareQuote className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                        <p className="text-sm leading-relaxed text-slate-700">
                          {rev.comment}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
