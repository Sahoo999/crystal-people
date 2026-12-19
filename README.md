# Crystal People (Lite)

An internal monthly performance check-in platform built for **Crystal Group** (20-person team), combining role-based Manager & Employee workflows, Supabase PostgreSQL persistence, SSR preloading, and grounded Google Gemini AI capabilities.

---

## Architecture Overview

```mermaid
flowchart LR
  UI["Browser UI (React 19)<br/>LoginView · ManagerDashboard · EmployeeDashboard"]
  SSR["Next.js 15 App Router<br/>SSR Preload (src/app/page.tsx)"]
  API["Server Route Handlers<br/>/api/health · /api/reviews · /api/ai/*"]
  DB[("Supabase PostgreSQL<br/>employees · reviews")]
  AI["Google Gemini API<br/>JSON Mode + Model Fallback"]

  UI -->|Initial Load| SSR
  SSR -->|Preloaded Props| UI
  SSR --> DB
  UI -->|Mutations & AI| API
  API --> DB
  API --> AI
```

### Design Principles
- **Zero-Waterfall Initial Load:** `src/app/page.tsx` runs as a dynamic Server Component (`force-dynamic`) that preloads employees, historical reviews, and service health during SSR—eliminating client loading flashes on first paint.
- **Server-Only AI & Validation Boundary:** All Gemini API requests and Supabase mutations execute in Next.js Route Handlers (`/api/*`), keeping API keys off the client bundle and enforcing strict input invariants.
- **Grounded, Non-Decorative AI:** AI is embedded directly into high-friction review moments (catching score–comment contradictions before saving, synthesizing 3-month trends into 30-day actions, and answering HR queries strictly from pre-aggregated live database rows).

---

## Tech Stack

| Layer | Technology | Notes |
| --- | --- | --- |
| **Framework** | Next.js 15 (App Router), React 19, TypeScript | SSR preloading + server-side API routes |
| **Styling** | Tailwind CSS v4 | Responsive SaaS layout, custom SVG multi-metric chart |
| **Database** | Supabase (PostgreSQL) | Relational schema, stored generated scores, prototype RLS |
| **AI Layer** | Google Gemini REST API | Structured JSON mode + fallback (`gemini-flash-latest` → `gemini-3-flash-preview` → `gemini-3.1-flash-lite` → `gemini-2.5-flash-lite`) |

---

## Reviewer Quick-Start (60-Second Walkthrough)

No account creation is required—the app uses a frictionless role selector for evaluation:

1. **Manager Flow (`Sarah Chen`):**
   - Click **Enter Manager Dashboard** on the login screen.
   - Inspect live KPIs across all **20 Crystal Group employees** (completed vs. pending check-ins, month average, and coaching focus count).
   - Select any employee, score **Output Quality**, **Attendance**, and **Teamwork** (`1–5`), type a draft comment, and click **AI Check & Sharpen** to test mismatch detection and Situation–Behavior–Impact (SBI) feedback rewriting before submitting to Supabase.
2. **HR Copilot (`AI HR Copilot` tab):**
   - Click *"Who hasn't been reviewed this month?"* or ask a custom question—answers are grounded in live Supabase rows.
3. **Employee Flow:**
   - Use the top-bar **Quick Role Switcher** (e.g., switch to **Aarav Patel**, **Liam O'Connor**, or **Marcus Vance**) to view their personal score averages, SVG trajectory chart, AI 3-month growth plan, and chronological feedback timeline.

---

## Database Design (`supabase/schema.sql`)

| Table | Purpose | Key Constraints & Invariants |
| --- | --- | --- |
| `public.employees` | 20 seeded Crystal Group team members across 5 departments | `id` PK (`emp-01`..`emp-20`), unique `email`, idempotent `ON CONFLICT` seed |
| `public.reviews` | One row per monthly performance check-in | `output_quality`, `attendance`, `teamwork` (`1..5` check), `score` (`GENERATED ALWAYS AS` stored average), `UNIQUE (employee_id, review_month)`, `updated_at` trigger |

---

## API Surface

| Endpoint | Method | Responsibility |
| --- | --- | --- |
| `/api/health` | `GET` | Verifies Supabase connectivity, table readiness, row counts, and Gemini API configuration |
| `/api/reviews` | `GET`, `POST` | Fetches roster & reviews; validates `1–5` integer scores, `YYYY-MM` format, and comment length; upserts by `(employee_id, review_month)` |
| `/api/ai/review-assist` | `POST` | Evaluates score-vs-comment alignment (`ok` / `warning` / `mismatch`) and suggests specific SBI feedback |
| `/api/ai/trend-summary` | `POST` | Summarizes 3–4 months of check-ins into trajectory, strengths, watchouts, and 30-day actions (targeting low scorers `≤ 3.2` or any metric `≤ 2`) |
| `/api/ai/hr-copilot` | `POST` | Fetches live Supabase rows, precomputes deterministic pending lists and score deltas, and answers plain-English HR questions in JSON mode |

---

## Project Structure

```text
crystal-people/
├── supabase/
│   └── schema.sql                 # Idempotent schema, RLS policies, and 20-employee seed data
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── health/route.ts    # DB + AI readiness check
│   │   │   ├── reviews/route.ts   # Review read & validated upsert
│   │   │   └── ai/                # review-assist, trend-summary, hr-copilot
│   │   ├── layout.tsx
│   │   └── page.tsx               # SSR preload entry point
│   ├── components/
│   │   ├── CrystalPeopleApp.tsx   # Session state & top-bar role switcher
│   │   ├── LoginView.tsx          # Manager + 20-employee demo selector
│   │   ├── ManagerDashboard.tsx   # 20-person roster, 1-5 scorer, AI Copilot
│   │   ├── EmployeeDashboard.tsx  # Personal metrics & chronological timeline
│   │   ├── ScoreTrendChart.tsx    # Custom SVG multi-series score chart
│   │   └── TrendInsightsCard.tsx  # AI 3-month trend & 30-day action plan
│   ├── lib/
│   │   ├── constants.ts           # Dimensions, rubrics, date helpers, seed roster
│   │   ├── gemini.ts              # Server-only Gemini client with model fallback
│   │   └── supabase.ts            # Supabase client & typed data loader
│   └── types/index.ts
├── SUBMISSION_NOTE.md             # AI design rationale & production roadmap
└── .env.example
```

---

## Local Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Initialize Supabase**
   - Open your **Supabase Dashboard → SQL Editor** and run [`supabase/schema.sql`](./supabase/schema.sql).
   - This creates `employees` and `reviews` and seeds 20 employees plus multi-month check-in history relative to `CURRENT_DATE`.

3. **Configure environment variables**
   Copy `.env.example` to `.env.local`:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
   # Or if using Supabase's publishable key format:
   # NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   GEMINI_API_KEY=your-gemini-api-key
   ```

4. **Run locally**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

---

## Production Trade-offs & Roadmap

See [`SUBMISSION_NOTE.md`](./SUBMISSION_NOTE.md) for the short write-up on AI design choices and next-step improvements (Supabase Auth + `auth.uid()` RLS scoping, Postgres-cached AI summaries, audit logging, and Playwright E2E tests).
