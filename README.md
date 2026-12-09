# Crystal People (Lite)

An internal monthly performance check-in workspace built for **Crystal Group** (20-person team), covering Manager scoring, Employee feedback timelines, Supabase persistence, and practical Google Gemini AI workflows.

## Tech Stack

- **Frontend & API Routes:** Next.js (App Router), React 19, TypeScript, Tailwind CSS v4
- **Database:** Supabase (PostgreSQL + Row-Level Security prototype policies)
- **AI Layer:** Google Gemini API (`gemini-2.5-flash` with `gemini-2.0-flash` fallback) via server-side Next.js Route Handlers

---

## Key Features

### 1. Simple Role-Based Demo Login (No Auth Overhead)
- **Manager (`Sarah Chen`)**: One-click entry to manage all 20 Crystal Group employees.
- **Employee (Any of 20 Employees)**: Searchable picker and quick-demo chips (e.g., *Aarav Patel*, *Liam O'Connor*, *Marcus Vance*, *Noah Takahashi*, *Maya Lin*), plus a top-bar **Quick Role Switcher** to jump between Manager and Employee views in one click.

### 2. Manager Dashboard
- **Live Team KPIs**: Team size (20), completed vs. pending check-ins for the selected month, team average composite score, and coaching focus count.
- **20-Employee Roster**: Search by name/role/department and filter by `All`, `Pending`, `Done`, or `Support`.
- **1–5 Monthly Scoring Form**: Interactive scoring across **Output Quality**, **Attendance**, and **Teamwork** with live composite calculation and written comment persistence (`upsert` by `(employee_id, review_month)` so each monthly review stays cleanly one row).

### 3. Employee Dashboard
- **Score Summary & Averages**: Latest score, career average, check-in count, and per-dimension averages.
- **Multi-Metric SVG Trend Chart**: Plots Composite, Output Quality, Attendance, and Teamwork across recent months.
- **Chronological Feedback Timeline**: Clean timeline cards displaying timestamps, dimension breakdowns, and manager feedback.

### 4. Meaningful AI Workflows (Google Gemini)
1. **Score–Comment Consistency Checker & Feedback Coach** (`/api/ai/review-assist`):
   - Detects when numerical scores contradict the written comment (e.g., 2/5 scores paired with purely glowing praise, or vice versa).
   - Helps managers turn brief notes into specific, constructive, actionable feedback anchored to the actual scores—without inventing facts.
2. **3-Month Performance Trend & 30-Day Improvement Plan** (`/api/ai/trend-summary`):
   - Summarizes an employee's trajectory over their last 3–4 monthly check-ins in plain English.
   - Automatically flags low scorers or recent dips and generates concrete 30-day coaching actions.
3. **Plain-English HR Copilot** (`/api/ai/hr-copilot`):
   - Answers natural-language HR queries such as *"Who hasn't been reviewed this month?"* or *"Who needs coaching or has declining scores?"* strictly grounded in live Supabase rows.

---

## Local Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Create a Supabase project & run the schema**
   - Open your Supabase Dashboard → **SQL Editor**.
   - Paste and run [`supabase/schema.sql`](./supabase/schema.sql).
   - This creates `employees` and `reviews` (with one row per monthly review, generated composite `score`, and `created_at` timestamp) and seeds 20 Crystal Group employees plus 4 months of realistic check-in history.

3. **Configure environment variables**
   Copy `.env.example` to `.env.local` and fill in your credentials:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
   GEMINI_API_KEY=your-gemini-api-key
   ```

4. **Run the app**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

---

## Submission Note

See [`SUBMISSION_NOTE.md`](./SUBMISSION_NOTE.md) for the short write-up on why AI was integrated this way and what would be improved with more time.
