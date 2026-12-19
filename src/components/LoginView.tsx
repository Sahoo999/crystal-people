"use client";

import { useMemo, useState } from "react";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Database,
  Search,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
} from "lucide-react";
import { getInitials, MANAGER_USER, SEED_EMPLOYEES } from "@/lib/constants";
import type { DemoSessionUser, Employee } from "@/types";

interface LoginViewProps {
  employees: Employee[];
  supabaseReady: boolean;
  geminiReady: boolean;
  checking?: boolean;
  onSelectUser: (user: DemoSessionUser) => void;
}

const FEATURED_IDS = ["emp-01", "emp-03", "emp-07", "emp-05", "emp-02"];

export function LoginView({
  employees,
  supabaseReady,
  geminiReady,
  checking = false,
  onSelectUser,
}: LoginViewProps) {
  const [query, setQuery] = useState("");
  const roster = employees.length > 0 ? employees : SEED_EMPLOYEES;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return roster;
    return roster.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.role.toLowerCase().includes(q) ||
        e.department.toLowerCase().includes(q)
    );
  }, [roster, query]);

  const featured = useMemo(
    () => roster.filter((e) => FEATURED_IDS.includes(e.id)),
    [roster]
  );

  function loginAsEmployee(emp: Employee) {
    onSelectUser({
      role: "employee",
      employeeId: emp.id,
      name: emp.name,
      title: emp.role,
      department: emp.department,
      avatarColor: emp.avatar_color,
    });
  }

  return (
    <div className="flex min-h-screen flex-col justify-between bg-gradient-to-b from-slate-50 via-white to-slate-100/70 px-4 py-10 sm:px-6">
      <div className="mx-auto w-full max-w-5xl space-y-8">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-slate-900">
                  Crystal People
                </h1>
                <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-700 ring-1 ring-teal-200/80">
                  Lite
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Crystal Group · Monthly Performance Check-Ins (20-Person Team)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-medium ${
                checking
                  ? "border-slate-200 bg-slate-100 text-slate-600"
                  : supabaseReady
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-amber-200 bg-amber-50 text-amber-700"
              }`}
            >
              <Database className="h-3.5 w-3.5" />
              {checking
                ? "Checking Supabase…"
                : supabaseReady
                ? "Supabase Connected"
                : "Supabase Setup Needed"}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-medium ${
                checking
                  ? "border-slate-200 bg-slate-100 text-slate-600"
                  : geminiReady
                  ? "border-teal-200 bg-teal-50 text-teal-700"
                  : "border-amber-200 bg-amber-50 text-amber-700"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              {checking
                ? "Checking Gemini…"
                : geminiReady
                ? "Gemini AI Ready"
                : "Gemini Key Missing"}
            </span>
          </div>
        </div>

        {/* Main 2-Role Selector */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Manager Role Card */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                <ShieldCheck className="h-3.5 w-3.5 text-teal-700" />
                Manager Workspace
              </div>

              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Sign in as Manager
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">
                  Score your 20 direct reports across Output Quality, Attendance,
                  and Teamwork, run AI feedback consistency checks, and query HR
                  trends in plain English.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-900 text-sm font-bold text-white">
                    SC
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {MANAGER_USER.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {MANAGER_USER.title} · Manages 20 employees
                    </p>
                  </div>
                </div>
                <ul className="mt-3 space-y-1.5 text-xs text-slate-600">
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-teal-600" />
                    Monthly 1–5 scoring + written check-in reviews
                  </li>
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-teal-600" />
                    AI score–comment mismatch detector &amp; feedback coach
                  </li>
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-teal-600" />
                    Plain-English HR Copilot across live Supabase rows
                  </li>
                </ul>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSelectUser(MANAGER_USER)}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Enter Manager Dashboard
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {/* Employee Role Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-700">
                <UserCheck className="h-3.5 w-3.5" />
                Employee Workspace
              </div>
              <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                <Users className="h-3.5 w-3.5" />
                {roster.length} Employees
              </span>
            </div>

            <h2 className="mt-3 text-lg font-bold text-slate-900">
              Sign in as an Employee
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Pick any Crystal Group team member to inspect their monthly score
              history, manager feedback timeline, and AI growth plan.
            </p>

            {/* Quick demo picks */}
            <div className="mt-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Quick Demo Picks (Diverse Trajectories)
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {featured.map((emp) => (
                  <button
                    key={emp.id}
                    type="button"
                    onClick={() => loginAsEmployee(emp)}
                    className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 transition hover:border-teal-300 hover:bg-teal-50"
                  >
                    <span
                      className="flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white"
                      style={{ backgroundColor: emp.avatar_color }}
                    >
                      {getInitials(emp.name)}
                    </span>
                    {emp.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Search all 20 */}
            <div className="relative mt-4">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search any of the 20 employees by name, role, or department…"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="mt-3 grid max-h-64 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
              {filtered.map((emp) => (
                <button
                  key={emp.id}
                  type="button"
                  onClick={() => loginAsEmployee(emp)}
                  className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-white p-2.5 text-left transition hover:border-teal-400 hover:bg-teal-50/40"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                      style={{ backgroundColor: emp.avatar_color }}
                    >
                      {getInitials(emp.name)}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900">
                        {emp.name}
                      </p>
                      <p className="truncate text-[11px] text-slate-500">
                        {emp.role} · {emp.department}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                </button>
              ))}
              {filtered.length === 0 && (
                <p className="col-span-2 py-6 text-center text-xs text-slate-500">
                  No employees match &ldquo;{query}&rdquo;.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      <p className="mx-auto mt-8 text-center text-xs text-slate-400">
        Crystal Group · Internal Performance Tool Prototype · Simple Demo Login (No Auth Required)
      </p>
    </div>
  );
}
