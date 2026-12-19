"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeftRight,
  Building2,
  Database,
  LogOut,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { MANAGER_USER, SEED_EMPLOYEES } from "@/lib/constants";
import type { DemoSessionUser, Employee, Review } from "@/types";
import { EmployeeDashboard } from "./EmployeeDashboard";
import { LoginView } from "./LoginView";
import { ManagerDashboard } from "./ManagerDashboard";

interface HealthState {
  supabaseConfigured: boolean;
  supabaseSchemaReady: boolean;
  geminiConfigured: boolean;
  error: string | null;
}

interface CrystalPeopleAppProps {
  initialEmployees?: Employee[];
  initialReviews?: Review[];
  initialHealth?: HealthState;
}

export function CrystalPeopleApp({
  initialEmployees,
  initialReviews,
  initialHealth,
}: CrystalPeopleAppProps) {
  const [sessionUser, setSessionUser] = useState<DemoSessionUser | null>(null);
  const [employees, setEmployees] = useState<Employee[]>(
    initialEmployees && initialEmployees.length > 0
      ? initialEmployees
      : SEED_EMPLOYEES
  );
  const [reviews, setReviews] = useState<Review[]>(initialReviews ?? []);
  const [loading, setLoading] = useState(!initialHealth);
  const [health, setHealth] = useState<HealthState>(
    initialHealth ?? {
      supabaseConfigured: false,
      supabaseSchemaReady: false,
      geminiConfigured: false,
      error: null,
    }
  );

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [healthRes, dataRes] = await Promise.all([
        fetch("/api/health", { cache: "no-store" }),
        fetch("/api/reviews", { cache: "no-store" }),
      ]);
      const healthJson = (await healthRes.json()) as HealthState;
      setHealth(healthJson);

      const dataJson = (await dataRes.json()) as {
        employees?: Employee[];
        reviews?: Review[];
      };
      if (dataJson.employees && dataJson.employees.length > 0) {
        setEmployees(dataJson.employees);
      }
      if (dataJson.reviews) {
        setReviews(dataJson.reviews);
      }
    } catch (err) {
      setHealth((prev) => ({
        ...prev,
        error:
          err instanceof Error ? err.message : "Failed to load application state.",
      }));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!initialHealth) {
      void loadAll();
    }
  }, [initialHealth, loadAll]);

  function handleReviewSaved(saved: Review) {
    setReviews((prev) => {
      const rest = prev.filter(
        (r) =>
          !(
            r.employee_id === saved.employee_id &&
            r.review_month === saved.review_month
          )
      );
      return [saved, ...rest];
    });
  }

  const activeEmployee = useMemo(() => {
    if (!sessionUser || sessionUser.role !== "employee") return null;
    return (
      employees.find((e) => e.id === sessionUser.employeeId) ?? employees[0] ?? null
    );
  }, [sessionUser, employees]);

  const activeEmployeeReviews = useMemo(() => {
    if (!activeEmployee) return [];
    return reviews.filter((r) => r.employee_id === activeEmployee.id);
  }, [activeEmployee, reviews]);

  const supabaseReady = health.supabaseConfigured && health.supabaseSchemaReady;

  if (!sessionUser) {
    return (
      <div>
        {!loading && !supabaseReady && (
          <div className="border-b border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-amber-700" />
                <span>
                  <strong>Supabase setup required:</strong>{" "}
                  {health.error ||
                    "Configure NEXT_PUBLIC_SUPABASE_URL & NEXT_PUBLIC_SUPABASE_ANON_KEY and run supabase/schema.sql."}
                </span>
              </div>
              <button
                type="button"
                onClick={() => void loadAll()}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-900 px-2.5 py-1 font-semibold text-white hover:bg-amber-800"
              >
                <RefreshCw className="h-3 w-3" />
                Re-check
              </button>
            </div>
          </div>
        )}

        <LoginView
          employees={employees}
          supabaseReady={supabaseReady}
          geminiReady={health.geminiConfigured}
          checking={loading}
          onSelectUser={(user) => setSessionUser(user)}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Sticky Top App Bar */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white">
              <Building2 className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-slate-900">
                  Crystal People
                </span>
                <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-700 ring-1 ring-teal-200">
                  {sessionUser.role === "manager" ? "Manager" : "Employee"}
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Signed in as {sessionUser.name} ({sessionUser.title})
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Live status pills */}
            <span
              className={`hidden items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium sm:inline-flex ${
                supabaseReady
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-amber-200 bg-amber-50 text-amber-700"
              }`}
            >
              <Database className="h-3 w-3" />
              {supabaseReady ? "Supabase Live" : "DB Setup Needed"}
            </span>
            <span
              className={`hidden items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium md:inline-flex ${
                health.geminiConfigured
                  ? "border-teal-200 bg-teal-50 text-teal-700"
                  : "border-amber-200 bg-amber-50 text-amber-700"
              }`}
            >
              <Sparkles className="h-3 w-3" />
              {health.geminiConfigured ? "Gemini AI" : "AI Key Missing"}
            </span>

            {/* Quick Role Switcher for Reviewer Convenience */}
            <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1">
              <ArrowLeftRight className="h-3.5 w-3.5 text-slate-400" />
              <select
                aria-label="Switch demo role or employee"
                value={
                  sessionUser.role === "manager"
                    ? "manager"
                    : sessionUser.employeeId ?? ""
                }
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === "manager") {
                    setSessionUser(MANAGER_USER);
                    return;
                  }
                  const emp = employees.find((x) => x.id === val);
                  if (emp) {
                    setSessionUser({
                      role: "employee",
                      employeeId: emp.id,
                      name: emp.name,
                      title: emp.role,
                      department: emp.department,
                      avatarColor: emp.avatar_color,
                    });
                  }
                }}
                className="bg-transparent text-xs font-medium text-slate-800 focus:outline-none"
              >
                <option value="manager">Manager · {MANAGER_USER.name}</option>
                <optgroup label="Switch to Employee View">
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      Employee · {emp.name}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            <button
              type="button"
              onClick={() => setSessionUser(null)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {!loading && !supabaseReady && (
          <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <div>
                  <p className="font-semibold">
                    Supabase database connection is not ready yet
                  </p>
                  <p className="mt-0.5 text-amber-800">
                    {health.error ||
                      "Add NEXT_PUBLIC_SUPABASE_URL & NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local and run supabase/schema.sql."}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void loadAll()}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-900 px-3 py-1.5 font-semibold text-white hover:bg-amber-800"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry Connection
              </button>
            </div>
          </div>
        )}

        {sessionUser.role === "manager" ? (
          <ManagerDashboard
            employees={employees}
            reviews={reviews}
            managerName={sessionUser.name}
            onReviewSaved={handleReviewSaved}
            onInspectEmployeeView={(emp) =>
              setSessionUser({
                role: "employee",
                employeeId: emp.id,
                name: emp.name,
                title: emp.role,
                department: emp.department,
                avatarColor: emp.avatar_color,
              })
            }
          />
        ) : activeEmployee ? (
          <EmployeeDashboard
            employee={activeEmployee}
            reviews={activeEmployeeReviews}
          />
        ) : null}
      </main>
    </div>
  );
}
