# TailorCV

AI-powered CV tailoring for job seekers. Paste your CV and a job description, get a match score, see skill gaps, accept AI-rewritten bullet points, and track every application.

## Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, Tailwind CSS, React Router v6 |
| Backend | Supabase (Postgres, Auth, Storage, Edge Functions) |
| AI | OpenAI GPT-4o-mini or Anthropic Claude 3 Haiku (Edge Function only) |
| PDF | pdf.js (browser-side extraction) |
| Diff | jsdiff |
| Deployment | Vercel or Netlify (frontend) + Supabase (backend) |

## Setup

### 1. Create a Supabase project

Go to [supabase.com](https://supabase.com) and create a new project.

### 2. Run the database schema

In your Supabase dashboard → SQL Editor, paste and run the contents of `supabase/schema.sql`.

### 3. Create the Storage bucket

Dashboard → Storage → New bucket → Name: `cvs` → Private bucket.

### 4. Deploy Edge Functions

Install the Supabase CLI and run:

```bash
supabase login
supabase link --project-ref <your-project-ref>
supabase functions deploy analyze-match
supabase functions deploy rewrite-bullets
```

### 5. Add secrets to Supabase

```bash
# Use OpenAI
supabase secrets set OPENAI_API_KEY=sk-...

# Or use Anthropic instead
supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
```

### 6. Set up frontend environment variables

Copy `.env.local.example` to `.env.local`:

```bash
cp .env.local.example .env.local
```

Fill in your values from Supabase Dashboard → Settings → API:

```
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

### 7. Run locally

```bash
npm install
npm run dev
```

App runs at `http://localhost:5173`.

### 8. Demo mode

Visit `/new?demo=true` to run a full demo session without signing up. The page pre-fills a sample CV and job description from the Pakistani tech industry.

## Deploy to Vercel

```bash
npm install -g vercel
vercel
```

Set the environment variables in the Vercel dashboard under Project → Settings → Environment Variables.

## Deploy to Netlify

```bash
npm run build
# drag the dist/ folder to Netlify Drop, or use the Netlify CLI
```

## Project structure

```
src/
├── components/       # Shared UI (Layout, DiffViewer, ScoreBadge, StatusBadge)
├── contexts/         # AuthContext (Supabase session)
├── lib/              # supabase.ts, db.ts, pdfExtract.ts, export.ts, demo.ts
├── pages/            # Landing, Login, Signup, Dashboard, NewSession, Results, ApplicationDetail
├── types/            # database.ts (Supabase schema types)
└── index.css         # Tailwind + custom component classes

supabase/
├── functions/
│   ├── analyze-match/   # LLM keyword gap analysis
│   └── rewrite-bullets/ # LLM bullet point rewrites
└── schema.sql           # All tables + RLS policies
```

## Color palette

| Token | Hex | Usage |
|-------|-----|-------|
| Navy | `#0F183D` | Primary, headers, sidebar |
| Pink | `#FF3088` | Buttons, accents, scores |
| White | `#FFFFFF` | Background, cards |

## Security

- LLM API keys are stored exclusively in Supabase secrets — they never reach the browser.
- Row Level Security is enabled on all tables. Every policy restricts access to `auth.uid() = user_id`.
- Storage bucket is private; upload paths are scoped to the user's ID.
