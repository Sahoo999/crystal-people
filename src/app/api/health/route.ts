import { NextResponse } from "next/server";
import { isGeminiConfigured } from "@/lib/gemini";
import { fetchAllDataFromSupabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = await fetchAllDataFromSupabase();

  return NextResponse.json({
    supabaseConfigured: db.configured,
    supabaseSchemaReady: db.schemaReady,
    employeeCount: db.employees.length,
    reviewCount: db.reviews.length,
    geminiConfigured: isGeminiConfigured(),
    error: db.error ?? null,
  });
}
