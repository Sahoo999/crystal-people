import { NextRequest, NextResponse } from "next/server";
import {
  createSupabaseServerClient,
  fetchAllDataFromSupabase,
} from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const employeeId = request.nextUrl.searchParams.get("employeeId");
  const result = await fetchAllDataFromSupabase();

  if (!result.configured || !result.schemaReady) {
    return NextResponse.json(result, {
      status: result.configured ? 503 : 200,
    });
  }

  const filteredReviews = employeeId
    ? result.reviews.filter((r) => r.employee_id === employeeId)
    : result.reviews;

  return NextResponse.json({
    ...result,
    reviews: filteredReviews,
  });
}

function isValidScore(val: unknown): val is number {
  return typeof val === "number" && Number.isInteger(val) && val >= 1 && val <= 5;
}

export async function POST(request: NextRequest) {
  const client = createSupabaseServerClient();
  if (!client) {
    return NextResponse.json(
      {
        error:
          "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.",
      },
      { status: 503 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const employeeId =
    typeof body.employee_id === "string" ? body.employee_id.trim() : "";
  const reviewMonth =
    typeof body.review_month === "string" ? body.review_month.trim() : "";
  const comment = typeof body.comment === "string" ? body.comment.trim() : "";
  const reviewerName =
    typeof body.reviewer_name === "string" && body.reviewer_name.trim()
      ? body.reviewer_name.trim()
      : "Sarah Chen";

  const outputQuality = Number(body.output_quality);
  const attendance = Number(body.attendance);
  const teamwork = Number(body.teamwork);

  if (!employeeId) {
    return NextResponse.json(
      { error: "employee_id is required." },
      { status: 400 }
    );
  }
  if (!/^\d{4}-\d{2}$/.test(reviewMonth)) {
    return NextResponse.json(
      { error: "review_month must use YYYY-MM format." },
      { status: 400 }
    );
  }
  if (
    !isValidScore(outputQuality) ||
    !isValidScore(attendance) ||
    !isValidScore(teamwork)
  ) {
    return NextResponse.json(
      { error: "All 3 dimension scores must be integers from 1 to 5." },
      { status: 400 }
    );
  }
  if (comment.length < 5) {
    return NextResponse.json(
      { error: "Please write a meaningful review comment (at least 5 characters)." },
      { status: 400 }
    );
  }

  // Look up employee so employee_name is always authoritative
  const { data: emp, error: empError } = await client
    .from("employees")
    .select("id, name")
    .eq("id", employeeId)
    .maybeSingle();

  if (empError) {
    return NextResponse.json(
      { error: `Failed to verify employee: ${empError.message}` },
      { status: 500 }
    );
  }
  if (!emp) {
    return NextResponse.json(
      { error: `Employee '${employeeId}' was not found in Supabase.` },
      { status: 404 }
    );
  }

  const { data: saved, error: upsertError } = await client
    .from("reviews")
    .upsert(
      {
        employee_id: emp.id,
        employee_name: emp.name,
        review_month: reviewMonth,
        output_quality: outputQuality,
        attendance,
        teamwork,
        comment,
        reviewer_name: reviewerName,
      },
      { onConflict: "employee_id,review_month" }
    )
    .select("*")
    .single();

  if (upsertError) {
    return NextResponse.json(
      { error: `Supabase save failed: ${upsertError.message}` },
      { status: 500 }
    );
  }

  return NextResponse.json({
    review: {
      ...saved,
      output_quality: Number(saved.output_quality),
      attendance: Number(saved.attendance),
      teamwork: Number(saved.teamwork),
      score: Number(saved.score),
    },
  });
}
