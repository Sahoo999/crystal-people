import { CrystalPeopleApp } from "@/components/CrystalPeopleApp";
import { SEED_EMPLOYEES } from "@/lib/constants";
import { isGeminiConfigured } from "@/lib/gemini";
import { fetchAllDataFromSupabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const db = await fetchAllDataFromSupabase();

  return (
    <CrystalPeopleApp
      initialEmployees={db.employees.length > 0 ? db.employees : SEED_EMPLOYEES}
      initialReviews={db.reviews}
      initialHealth={{
        supabaseConfigured: db.configured,
        supabaseSchemaReady: db.schemaReady,
        geminiConfigured: isGeminiConfigured(),
        error: db.error ?? null,
      }}
    />
  );
}
