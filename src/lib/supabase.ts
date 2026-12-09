import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Employee, Review } from "@/types";

export function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    "";
  const configured =
    Boolean(url) &&
    Boolean(anonKey) &&
    !url.includes("your-project-ref") &&
    !anonKey.includes("your-supabase-anon-key");

  return { url, anonKey, configured };
}

export function createSupabaseServerClient(): SupabaseClient | null {
  const { url, anonKey, configured } = getSupabaseConfig();
  if (!configured) return null;

  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export interface SupabaseDataResult {
  configured: boolean;
  schemaReady: boolean;
  employees: Employee[];
  reviews: Review[];
  error?: string;
}

export async function fetchAllDataFromSupabase(): Promise<SupabaseDataResult> {
  const client = createSupabaseServerClient();
  if (!client) {
    return {
      configured: false,
      schemaReady: false,
      employees: [],
      reviews: [],
      error:
        "Supabase environment variables are not configured yet (NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY).",
    };
  }

  const [empRes, revRes] = await Promise.all([
    client.from("employees").select("*").order("id", { ascending: true }),
    client
      .from("reviews")
      .select("*")
      .order("review_month", { ascending: false })
      .order("created_at", { ascending: false }),
  ]);

  if (empRes.error || revRes.error) {
    const msg = empRes.error?.message || revRes.error?.message || "Unknown Supabase error";
    const schemaMissing =
      msg.includes("does not exist") ||
      msg.includes("schema cache") ||
      empRes.error?.code === "42P01" ||
      revRes.error?.code === "42P01";

    return {
      configured: true,
      schemaReady: !schemaMissing,
      employees: [],
      reviews: [],
      error: schemaMissing
        ? "Supabase connected, but tables 'employees' / 'reviews' were not found. Run supabase/schema.sql in your Supabase SQL Editor."
        : msg,
    };
  }

  const normalizedReviews: Review[] = (revRes.data ?? []).map((row) => ({
    ...row,
    output_quality: Number(row.output_quality),
    attendance: Number(row.attendance),
    teamwork: Number(row.teamwork),
    score: Number(row.score),
  }));

  return {
    configured: true,
    schemaReady: true,
    employees: (empRes.data ?? []) as Employee[],
    reviews: normalizedReviews,
  };
}
