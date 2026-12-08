# Clarity | AIHER Wardha Study Companion

**Tagline:** *Less hunting. More clarity.*

Clarity is a calm, mobile-first study web app for **Adani Institute of Higher Education and Research (AIHER), Sawangi (Meghe), Wardha, Maharashtra**, serving both **medical** (MBBS, BDS, BAMS, BPT, Nursing, Pharmacy, Allied Health) and **engineering** (FEAT) students.

## AIHER Branding & Logo Files

Place your official logo files in `public/brand/`:
- `public/brand/aiher-logo.svg` (or `.png`) — light mode logo (rendered at min `32px` height in the header)
- `public/brand/aiher-logo-dark.svg` (optional) — dark mode logo

If the logo files are not present, `<BrandLogo />` renders a clean `"AIHER"` text placeholder.

### `OFFICIAL_APP` Flag
In [`src/lib/config/brand.ts`](./src/lib/config/brand.ts), set `OFFICIAL_APP: true` once AIHER officially endorses the platform to hide the student-run disclaimer in the footer and FAQ.

### Adding a Faculty or Programme
Admins can manage faculties and programmes from `/admin/faculties` (or by inserting into `faculties`, `institutes`, `programmes`, and `terms` in Supabase).

## Demo Accounts (Local Testing Only)

To test Student, Medical Student, Faculty Admin, and Super Admin logins without real email or Google sign-in:
1. Set `DEMO_MODE=true` and `DEMO_ALLOWED_SUPABASE_URL=<your-dev-supabase-url>` in `.env.local`.
2. Run `npm run seed:demo` to create the 4 pre-confirmed demo accounts (`student.demo@example.com` / `Student@Demo2026`, `medstudent.demo@example.com` / `MedStudent@Demo2026`, `faculty.demo@example.com` / `Faculty@Demo2026`, `admin.demo@example.com` / `Admin@Demo2026`) and sample bookmarks/progress.
3. **Delete the demo users before launch** by running `npm run remove:demo` and removing `DEMO_MODE=true`.

## Features

- **Public Landing & Directory (`/`, `/browse`)**: Calm editorial layout with dark mode, low-data mode toggle, sample subject preview, and branch/semester filtering.
- **Auth & Saved Preferences (`/login`, `/onboarding`)**: Google OAuth and college email sign-in via Supabase Auth, remembering branch, year, semester, and exam date.
- **Home Dashboard (`/home`)**: Opens on the student's saved branch & semester with subject cards, exam countdown, and recently viewed items.
- **Subject Workspace (`/subjects/[slug]`)**:
  - **Papers tab**: Filter by year, exam type (`mid-sem`, `end-sem`, `re-exam`), and marks; **Most repeated topics** summary; in-app PDF viewer; download + offline caching; bookmarking; wrong-file reporting dialog.
  - **Syllabus tab**: Pattern selector (`2024 Pattern` / `2019 Pattern`), credits, marking scheme, reference books, and per-user unit completion progress bar.
  - **Practicals tab**: Experiment aims, theory, procedures, sample code, viva question bank, and downloadable lab manual template.
- **Global Search (`/search`)**: Search across subjects, papers (e.g., `Thermodynamics 2022 end-sem`), and syllabus topics.
- **Bookmarks, Notes & Offline Library (`/saved`)**: Saved papers/topics, personal revision notes, and cached offline PDFs.
- **Contributor Upload & Admin Panel (`/upload`, `/admin`)**: Contributors submit PDFs to `uploads_queue`; admins manage branches/subjects/syllabus versions, approve/reject uploads, resolve reports, and view most-downloaded subject stats.

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create `.env.local` from `.env.example` and fill in your Supabase credentials:
   ```bash
   cp .env.example .env.local
   ```

   Required environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`: Your Supabase project URL (`https://<ref>.supabase.co`)
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Your Supabase anon/public key
   - `SUPABASE_SERVICE_ROLE_KEY`: Server-only Supabase service role key (used for admin user invites, audit logs, and seeding the first admin; never expose to the browser)
   - `ADMIN_SEED_EMAIL`: Email address of the first administrator for `scripts/seed-admin.mjs`
   - `NEXT_PUBLIC_SITE_URL`: App origin (e.g. `http://localhost:3000` locally or your Vercel URL in production)
   - `JUDGE0_URL`: Judge0 CE API base URL (e.g. `https://judge0-ce.p.rapidapi.com` or your self-hosted Judge0 URL) for C, C++, Java, and server-side Python/JS execution
   - `JUDGE0_API_KEY`: Your RapidAPI key or Judge0 `X-Auth-Token` (kept server-side only in `/api/run`, rate-limited to 20 runs/minute/user)

   > **Preview fallback:** If Supabase environment variables are omitted locally, Clarity still runs in local preview mode with seeded data (Computer Sem 4 Operating Systems, DBMS, Computer Networks + Mechanical Thermodynamics) and `localStorage` persistence for bookmarks, notes, unit progress, and demo uploads.

3. Provision the Supabase database and seed data:
   - Open your Supabase project's **SQL Editor**.
   - Run [`supabase/schema.sql`](./supabase/schema.sql) to create all tables, indexes, full-text search indexes, Row Level Security (RLS) policies, triggers, and the `study-pdfs` Storage bucket.
   - Run [`supabase/seed.sql`](./supabase/seed.sql) to seed 1 college, 6 branches (`Computer`, `IT`, `Mechanical`, `Civil`, `Electrical`, `E&TC`), Computer Semester 4 subjects, syllabus versions, units, topics, practicals, viva questions, and sample papers.

4. Configure Supabase Auth providers:
   - Enable **Email** provider in Supabase Authentication.
   - Enable **Google** provider and add `<your-site-url>/auth/callback` to **Redirect URLs**.
   - To promote a user to contributor or admin in Supabase:
     ```sql
     update public.profiles set role = 'admin' where email = 'you@college.edu';
     ```

5. Run the development server:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

## Changing the domain

1. Add the new domain in **Vercel** under **Settings → Domains**, and set it as production.
2. Update `NEXT_PUBLIC_SITE_URL` in Vercel environment variables (no trailing slash, `https://`) and redeploy.
3. In **Supabase**, update **Authentication → URL Configuration**: **Site URL** and **Redirect URLs**.
4. In **Google Cloud Console**, update **Authorized JavaScript origins** and **Authorized redirect URIs** for Google sign-in.
5. Add the old domain to `OLD_HOSTS` (comma-separated) so visitors get a `308` permanent redirect to the new domain.
6. Re-share any saved links.

## Environment Variables

| Variable | Example Value | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | `https://clarity-aiher.vercel.app` | Canonical site URL (no trailing slash) |
| `OLD_HOSTS` | `clarity-old.vercel.app` | Comma-separated old hosts to `308` redirect |
| `ADDITIONAL_REDIRECT_URLS` | `https://staging.aiher.edu` | Extra allowed auth redirect origins |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://xyz.supabase.co` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `eyJ...` | Supabase public anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | `eyJ...` | Server-only admin & audit log key |
| `ADMIN_SEED_EMAIL` | `admin@aiher.edu` | First admin email for `scripts/seed-admin.mjs` |
| `JUDGE0_URL` | `https://ce.judge0.com` | Judge0 CE API base URL |
| `JUDGE0_API_KEY` | `your-key` | Optional RapidAPI / Judge0 auth token |
| `DEMO_MODE` | `false` | Enables demo login helper (dev only) |
| `DEMO_ALLOWED_SUPABASE_URL` | `https://dev.supabase.co` | Allowlist guard for `npm run seed:demo` |

## Deploy to Vercel

1. Push the repository to GitHub/GitLab/Bitbucket and import it in Vercel.
2. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_SITE_URL` in **Project Settings -> Environment Variables**.
3. Deploy—Next.js App Router, service worker headers, and Supabase SSR auth work out of the box.
