# Crystal People (Lite) — Submission Note

## Why did I use AI the way I did?

Instead of adding a generic "summarize this text" button or an ungrounded chatbot, I focused Gemini on three real bottlenecks that managers and small HR teams hit during monthly check-ins:

1. **Catching Score–Comment Mismatches & Vague Feedback Before Submission (`/api/ai/review-assist`)**
   In real performance cycles, managers often rush and give a `2/5` on Attendance while typing *"Great job this month!"*, or write vague one-liners like *"Needs to communicate better."* Running a lightweight consistency check and Situation–Behavior–Impact (SBI) polish *before* writing to Supabase improves data quality at the source—while keeping the manager fully in control (1-click apply or keep original).

2. **Turning Raw Monthly Numbers into Plain-English 3-Month Context & Coaching Actions (`/api/ai/trend-summary`)**
   Tables of `4, 3, 2` scores are easy to misread in isolation. Synthesizing the last 3–4 check-ins into trajectory, strengths, watchouts, and concrete 30-day actions helps both managers (preparing 1:1s for low scorers) and employees (understanding what to focus on next month).

3. **Grounding HR Q&A Strictly in Live Supabase Data (`/api/ai/hr-copilot`)**
   Managers shouldn't have to export CSVs just to ask *"Who hasn't been reviewed this month?"* or *"Who slipped over the last 3 months?"* The server fetches live `employees` and `reviews` rows from Supabase, precomputes deterministic pending lists and month-over-month deltas, and asks Gemini (in JSON mode, low temperature) to answer strictly from that snapshot so it never hallucinates employees or scores.

All Gemini calls happen in Next.js server routes so the API key stays private on the server rather than leaking into client bundles.

---

## What would I improve with more time?

- **Real Authentication & Row-Level Security (RLS):** Replace the hardcoded demo login with Supabase Auth (magic link / Google Workspace SSO) and scope RLS policies using `auth.uid()` so employees can only read their own reviews and managers can only write reviews for their direct reports.
- **Persistent AI Trend Caching & Audit Trail:** Store generated 3-month summaries in Supabase keyed by `(employee_id, latest_review_updated_at)` so repeated views don't re-consume AI quota, and log review edit history (`review_audit_log`) for HR compliance.
- **Automated Slack / Email Check-In Nudges:** Add a scheduled cron job near month-end to notify managers of pending check-ins and remind employees when new feedback is published.
- **Employee Self-Reflection & Goal Tracking:** Let employees submit a brief monthly self-check-in or 30-day goal progress note alongside the manager's review to make check-ins a two-way conversation.
- **Automated E2E & Integration Tests:** Add Playwright tests covering the manager submission flow, Supabase persistence, and AI JSON schema validation.
