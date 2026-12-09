import { NextRequest, NextResponse } from "next/server";
import { computeCompositeScore } from "@/lib/constants";
import { generateWithGemini } from "@/lib/gemini";
import type { ReviewAssistResponse } from "@/types";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      employeeName?: string;
      employeeRole?: string;
      department?: string;
      outputQuality?: number;
      attendance?: number;
      teamwork?: number;
      comment?: string;
      recentContext?: string;
    };

    const employeeName = body.employeeName?.trim() || "the employee";
    const employeeRole = body.employeeRole?.trim() || "Team Member";
    const department = body.department?.trim() || "Crystal Group";
    const outputQuality = Number(body.outputQuality ?? 3);
    const attendance = Number(body.attendance ?? 3);
    const teamwork = Number(body.teamwork ?? 3);
    const comment = body.comment?.trim() || "";

    if (comment.length < 3) {
      return NextResponse.json(
        { error: "Enter a brief draft comment first so AI can review and sharpen it." },
        { status: 400 }
      );
    }

    const avg = computeCompositeScore(outputQuality, attendance, teamwork);

    const systemPrompt = `You are an experienced People Ops & Engineering Manager coach at Crystal Group.
Your job has two parts:
1. Check whether the manager's 1-5 dimension scores align with the sentiment and substance of their written comment.
   - Flag "mismatch" (consistent: false) if high scores (>= 4 avg or all >= 4) are paired with clearly negative/critical text, OR if low scores (<= 2.5 avg or any dimension <= 2) are paired with purely glowing praise that ignores the low score.
   - Flag "warning" (consistent: true) if the comment is overly vague/generic (e.g., "good job") or omits a dimension that scored noticeably lower than others.
   - Otherwise mark "ok" (consistent: true).
2. Rewrite the draft into specific, constructive, actionable feedback (2-4 sentences) using Situation-Behavior-Impact tone, faithful to the given scores and the manager's own points. Do NOT invent fake projects or metrics that weren't mentioned. If a dimension scored <= 2, gently acknowledge the gap and suggest a concrete next step.

Respond strictly as JSON with keys:
{
  "consistent": boolean,
  "severity": "ok" | "warning" | "mismatch",
  "consistencyNote": string,
  "improvedComment": string,
  "coachingTip": string
}`;

    const userPrompt = `Employee: ${employeeName} (${employeeRole}, ${department})
Scores (1=Needs Immediate Support, 3=Meets Expectations, 5=Exceptional):
- Output Quality: ${outputQuality}/5
- Attendance: ${attendance}/5
- Teamwork: ${teamwork}/5
- Composite Average: ${avg}/5

Manager's draft comment:
"""
${comment}
"""
${body.recentContext ? `\nRecent review context:\n${body.recentContext}` : ""}`;

    const { data, modelUsed } = await generateWithGemini<ReviewAssistResponse>({
      systemPrompt,
      userPrompt,
      jsonMode: true,
      temperature: 0.25,
    });

    return NextResponse.json({
      ...data,
      modelUsed,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "AI assist failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
