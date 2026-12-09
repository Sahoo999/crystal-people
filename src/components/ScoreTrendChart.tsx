"use client";

import { formatShortMonth } from "@/lib/constants";
import type { Review } from "@/types";

interface ScoreTrendChartProps {
  reviews: Review[];
}

export function ScoreTrendChart({ reviews }: ScoreTrendChartProps) {
  const ordered = [...reviews]
    .sort((a, b) => a.review_month.localeCompare(b.review_month))
    .slice(-6);

  if (ordered.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 text-sm text-slate-500">
        No monthly reviews recorded yet to plot a trend.
      </div>
    );
  }

  const width = 560;
  const height = 210;
  const padLeft = 34;
  const padRight = 20;
  const padTop = 18;
  const padBottom = 34;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;

  const xFor = (idx: number) => {
    if (ordered.length === 1) return padLeft + chartW / 2;
    return padLeft + (idx / (ordered.length - 1)) * chartW;
  };

  const yFor = (val: number) => {
    const clamped = Math.max(1, Math.min(5, val));
    return padTop + ((5 - clamped) / 4) * chartH;
  };

  const buildPath = (getter: (r: Review) => number) =>
    ordered
      .map((r, i) => `${i === 0 ? "M" : "L"} ${xFor(i).toFixed(1)} ${yFor(getter(r)).toFixed(1)}`)
      .join(" ");

  const series = [
    {
      label: "Composite",
      color: "#0f172a",
      strokeWidth: 2.8,
      dashed: false,
      getter: (r: Review) => Number(r.score),
    },
    {
      label: "Output Quality",
      color: "#0f766e",
      strokeWidth: 2,
      dashed: false,
      getter: (r: Review) => r.output_quality,
    },
    {
      label: "Attendance",
      color: "#0369a1",
      strokeWidth: 1.8,
      dashed: true,
      getter: (r: Review) => r.attendance,
    },
    {
      label: "Teamwork",
      color: "#d97706",
      strokeWidth: 1.8,
      dashed: true,
      getter: (r: Review) => r.teamwork,
    },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Score Trajectory (1–5 Scale)
        </span>
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
          {series.map((s) => (
            <span key={s.label} className="inline-flex items-center gap-1.5">
              <span
                className="inline-block h-2 w-3 rounded-full"
                style={{ backgroundColor: s.color }}
              />
              {s.label}
            </span>
          ))}
        </div>
      </div>

      <div className="w-full overflow-hidden rounded-xl border border-slate-200/80 bg-white p-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-48 w-full"
          role="img"
          aria-label="Monthly performance score trend chart"
        >
          {[1, 2, 3, 4, 5].map((tick) => {
            const y = yFor(tick);
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeDasharray={tick === 3 ? "4 3" : undefined}
                  strokeWidth={1}
                />
                <text
                  x={padLeft - 10}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 text-[11px] font-medium"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {series.map((s) => (
            <path
              key={s.label}
              d={buildPath(s.getter)}
              fill="none"
              stroke={s.color}
              strokeWidth={s.strokeWidth}
              strokeDasharray={s.dashed ? "5 4" : undefined}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}

          {ordered.map((r, i) => {
            const x = xFor(i);
            const y = yFor(Number(r.score));
            return (
              <g key={r.id || r.review_month}>
                <circle
                  cx={x}
                  cy={y}
                  r={4.5}
                  fill="#0f172a"
                  stroke="#ffffff"
                  strokeWidth={2}
                />
                <text
                  x={x}
                  y={y - 10}
                  textAnchor="middle"
                  className="fill-slate-700 text-[11px] font-semibold"
                >
                  {Number(r.score).toFixed(1)}
                </text>
                <text
                  x={x}
                  y={height - 10}
                  textAnchor="middle"
                  className="fill-slate-500 text-[11px] font-medium"
                >
                  {formatShortMonth(r.review_month)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
