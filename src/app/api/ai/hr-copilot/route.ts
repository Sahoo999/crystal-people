import { NextRequest, NextResponse } from "next/server";
import { getCurrentReviewMonth } from "@/lib/constants";
import { generateWithGemini } from "@/lib/gemini";
import { fetchAllDataFromSupabase } from "@/lib/supabase";
import type { HRCopilotResponse } from "@/types";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      question?: string;
      currentMonth?: string;
    };

    const question = body.question?.trim() ?? "";
    const currentMonth = body.currentMonth?.trim() || getCurrentReviewMonth();

    if (question.length < 3) {
      return NextResponse.json(
        { error: "Please enter a question for the HR Copilot." },
        { status: 400 }
      );
    }

    const db = await fetchAllDataFromSupabase();
    if (!db.configured || !db.schemaReady) {
      return NextResponse.json(
        {
          error:
            db.error ||
            "Supabase must be connected and seeded before querying live HR records.",
        },
        { status: 503 }
      );
    }

    const reviewsByEmp = new Map<string, typeof db.reviews>();
    for (const r of db.reviews) {
      const list = reviewsByEmp.get(r.employee_id) ?? [];
      list.push(r);
      reviewsByEmp.set(r.employee_id, list);
    }

    const reviewedThisMonth: Array<Record<string, unknown>> = [];
    const notReviewedThisMonth: Array<Record<string, unknown>> = [];
    const teamSnapshot: Array<Record<string, unknown>> = [];

    for (const emp of db.employees) {
      const empReviews = [...(reviewsByEmp.get(emp.id) ?? [])].sort((a, b) =>
        a.review_month.localeCompare(b.review_month)
      );
      const thisMonthRev = empReviews.find((r) => r.review_month === currentMonth);
      const latest = empReviews[empReviews.length - 1];
      const prev = empReviews.length >= 2 ? empReviews[empReviews.length - 2] : null;
      const avgScore =
        empReviews.length > 0
          ? Number(
              (
                empReviews.reduce((s, r) => s + Number(r.score), 0) /
                empReviews.length
              ).toFixed(2)
            )
          : null;

      if (thisMonthRev) {
        reviewedThisMonth.push({
          name: emp.name,
          department: emp.department,
          role: emp.role,
          output_quality: thisMonthRev.output_quality,
          attendance: thisMonthRev.attendance,
          teamwork: thisMonthRev.teamwork,
          score: thisMonthRev.score,
          comment: thisMonthRev.comment,
        });
      } else {
        notReviewedThisMonth.push({
          name: emp.name,
          department: emp.department,
          role: emp.role,
          lastReviewMonth: latest?.review_month ?? "none",
          lastScore: latest?.score ?? null,
        });
      }

      teamSnapshot.push({
        id: emp.id,
        name: emp.name,
        department: emp.department,
        role: emp.role,
        reviewedInCurrentMonth: Boolean(thisMonthRev),
        overallAvgScore: avgScore,
        latestScore: latest?.score ?? null,
        scoreDeltaFromPrevMonth:
          latest && prev ? Number((latest.score - prev.score).toFixed(2)) : null,
        recentReviews: empReviews.slice(-3).map((r) => ({
          month: r.review_month,
          oq: r.output_quality,
          att: r.attendance,
          tw: r.teamwork,
          score: r.score,
          comment: r.comment,
        })),
      });
    }

    const systemPrompt = `You are Crystal People Copilot, an internal HR & performance check-in assistant for Crystal Group's 20-person team.
Answer the manager's plain-English question using ONLY the live Supabase dataset provided below.
Rules:
- Never invent employees, scores, months, or comments.
- When answering "who hasn't been reviewed this month", list EVERY employee from notReviewedThisMonth accurately (don't truncate with "etc." when the list is <= 20 people).
- Reference exact scores (out of 5), months, and departments when helpful.
- Keep the answer crisp, well-structured, and practical.

Return strictly valid JSON:
{
  "answer": string (plain English answer, concise paragraphs or bullet lines separated by \\n),
  "highlights": string[] (2-4 key takeaways or action items),
  "citedEmployees": string[] (exact names of employees referenced)
}`;

    const userPrompt = `Current Review Month: ${currentMonth}
Total Employees: ${db.employees.length}
Reviewed in ${currentMonth}: ${reviewedThisMonth.length}
Pending Review in ${currentMonth}: ${notReviewedThisMonth.length}

Not Yet Reviewed in ${currentMonth}:
${JSON.stringify(notReviewedThisMonth)}

Reviewed in ${currentMonth}:
${JSON.stringify(reviewedThisMonth)}

Full 20-Employee Recent History:
${JSON.stringify(teamSnapshot)}

Manager Question:
"${question}"`;

    const { data, modelUsed } = await generateWithGemini<HRCopilotResponse>({
      systemPrompt,
      userPrompt,
      jsonMode: true,
      temperature: 0.15,
    });

    return NextResponse.json({
      ...data,
      modelUsed,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "HR Copilot failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
