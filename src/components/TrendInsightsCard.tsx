"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Minus,
} from "lucide-react";
import type { Employee, Review, TrendSummaryResponse } from "@/types";

interface TrendInsightsCardProps {
  employee: Employee;
  reviews: Review[];
  compact?: boolean;
}

export function TrendInsightsCard({
  employee,
  reviews,
  compact = false,
}: TrendInsightsCardProps) {
  const [data, setData] = useState<TrendSummaryResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reviewSignature = reviews
    .map((r) => `${r.review_month}:${r.score}:${r.updated_at ?? r.created_at}`)
    .join("|");

  async function fetchTrend() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/ai/trend-summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employee, reviews }),
      });
      const json = (await res.json()) as TrendSummaryResponse & { error?: string };
      if (!res.ok) {
        throw new Error(json.error || "Could not generate AI trend summary.");
      }
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "AI request failed.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void fetchTrend();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [employee.id, reviewSignature]);

  const trajectoryMeta = {
    improving: {
      label: "Improving Trend",
      badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
      Icon: TrendingUp,
    },
    steady: {
      label: "Steady Performance",
      badge: "bg-teal-50 text-teal-700 border-teal-200",
      Icon: Minus,
    },
    declining: {
      label: "Declining Trend",
      badge: "bg-rose-50 text-rose-700 border-rose-200",
      Icon: TrendingDown,
    },
    insufficient_data: {
      label: "Awaiting History",
      badge: "bg-slate-100 text-slate-600 border-slate-200",
      Icon: Sparkles,
    },
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              AI 3-Month Trend & Growth Plan
            </h3>
            <p className="text-xs text-slate-500">
              Plain-English synthesis of recent check-ins
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void fetchTrend()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {loading && !data ? (
        <div className="flex items-center gap-2.5 py-8 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
          Summarizing {employee.name}&apos;s recent check-ins with Gemini…
        </div>
      ) : error ? (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-800">
          {error}
        </div>
      ) : data ? (
        <div className="mt-4 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {(() => {
              const meta = trajectoryMeta[data.trajectory] ?? trajectoryMeta.steady;
              const Icon = meta.Icon;
              return (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badge}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {meta.label}
                </span>
              );
            })()}
            {data.isLowScorer && (
              <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                <AlertTriangle className="h-3.5 w-3.5" />
                Coaching Recommended
              </span>
            )}
          </div>

          <div>
            <p className="text-sm font-semibold text-slate-900">{data.headline}</p>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              {data.summary}
            </p>
          </div>

          {!compact && (data.strengths.length > 0 || data.watchouts.length > 0) && (
            <div className="grid gap-3 sm:grid-cols-2">
              {data.strengths.length > 0 && (
                <div className="rounded-xl bg-emerald-50/60 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
                    Key Strengths
                  </p>
                  <ul className="mt-1.5 space-y-1 text-xs text-emerald-900">
                    {data.strengths.map((item, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {data.watchouts.length > 0 && (
                <div className="rounded-xl bg-amber-50/60 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
                    Areas to Watch
                  </p>
                  <ul className="mt-1.5 space-y-1 text-xs text-amber-900">
                    {data.watchouts.map((item, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {data.actionPlan.length > 0 && (
            <div
              className={`rounded-xl border p-3.5 ${
                data.isLowScorer
                  ? "border-rose-200 bg-rose-50/50"
                  : "border-slate-200 bg-slate-50/80"
              }`}
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                {data.isLowScorer
                  ? "Recommended 30-Day Improvement Actions"
                  : "Suggested Next-Month Focus"}
              </p>
              <ul className="mt-2 space-y-1.5 text-xs text-slate-700">
                {data.actionPlan.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-slate-900 text-[10px] font-bold text-white">
                      {idx + 1}
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
