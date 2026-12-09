import { NextRequest, NextResponse } from "next/server";
import { generateWithGemini } from "@/lib/gemini";
import type { Employee, Review, TrendSummaryResponse } from "@/types";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      employee?: Employee;
      reviews?: Review[];
    };

    const employee = body.employee;
    const reviews = [...(body.reviews ?? [])].sort((a, b) =>
      a.review_month.localeCompare(b.review_month)
    );

    if (!employee) {
      return NextResponse.json(
        { error: "Employee profile is required." },
        { status: 400 }
      );
    }

    if (reviews.length === 0) {
      const emptyResult: TrendSummaryResponse = {
        trajectory: "insufficient_data",
        headline: "No monthly check-ins recorded yet",
        summary: `${employee.name} does not have any completed monthly performance check-ins yet. Submit the first review to start tracking Output Quality, Attendance, and Teamwork trends.`,
        strengths: [],
        watchouts: [],
        actionPlan: [
          "Complete the initial monthly check-in across Output Quality, Attendance, and Teamwork.",
        ],
        isLowScorer: false,
      };
      return NextResponse.json(emptyResult);
    }

    const recent = reviews.slice(-4);
    const latest = recent[recent.length - 1];
    const overallAvg =
      recent.reduce((sum, r) => sum + Number(r.score), 0) / recent.length;

    const isLowScorer =
      Number(latest.score) <= 3.2 ||
      latest.output_quality <= 2 ||
      latest.attendance <= 2 ||
      latest.teamwork <= 2 ||
      overallAvg <= 3.2;

    const historyText = recent
      .map(
        (r) =>
          `- ${r.review_month}: Composite ${r.score}/5 (Output Quality ${r.output_quality}, Attendance ${r.attendance}, Teamwork ${r.teamwork}) | Comment: "${r.comment}"`
      )
      .join("\n");

    const systemPrompt = `You are a thoughtful People Operations advisor summarizing monthly performance check-in trends at Crystal Group.
Analyze the chronological monthly reviews (up to the last 3-4 months) in plain, human English.
Be specific to the actual scores and comments—never invent achievements not in the text.
If the employee is a low scorer or shows a recent dip (isLowScorer=true or declining trend), make the actionPlan concrete, practical, 30-day steps the manager and employee can take together. If they are performing strongly, make actionPlan growth/stretch recommendations.

Return strictly valid JSON:
{
  "trajectory": "improving" | "steady" | "declining" | "insufficient_data",
  "headline": string (5-9 words summarizing the trend),
  "summary": string (2-3 plain-English sentences covering the multi-month trend across Output Quality, Attendance, and Teamwork),
  "strengths": string[] (2-3 short bullet points),
  "watchouts": string[] (0-2 short bullet points; empty array if none),
  "actionPlan": string[] (2-3 concrete next-month actions)
}`;

    const userPrompt = `Employee: ${employee.name} — ${employee.role} (${employee.department})
Number of reviews: ${recent.length}
Average composite across shown months: ${overallAvg.toFixed(2)}/5
Needs targeted improvement support: ${isLowScorer ? "YES" : "No"}

Chronological Check-ins:
${historyText}`;

    const { data, modelUsed } = await generateWithGemini<
      Omit<TrendSummaryResponse, "isLowScorer" | "modelUsed">
    >({
      systemPrompt,
      userPrompt,
      jsonMode: true,
      temperature: 0.25,
    });

    return NextResponse.json({
      ...data,
      isLowScorer,
      modelUsed,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to summarize performance trend.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
