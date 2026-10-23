# Rihla (رحلة) — Child-Safe, Arabic-First AI Tutor

<p align="center">
  <strong>معلمك الذكي الصديق لرحلة تعليمية ممتعة وآمنة</strong><br>
  <em>An Arabic-first, child-safe AI tutor with Socratic guidance, IRT adaptive quizzes, PDF study guides, and verified parental consent.</em>
</p>

---

## Architecture Overview

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, Lucide Icons.
- **Backend & Database**: Supabase (PostgreSQL with Row Level Security, Triggers, RLS, and RPCs).
- **Edge Functions (Deno runtime)**:
  - `ai-tutor`: Streaming Socratic tutor responses with child-safe moderation, IRT ability adaptation, client-parsed document context, and rate limiting.
  - `safe-search`: Google Programmable Search proxy with strict `safe=active` and educational domain allowlist fallback.
  - `generate-study-guide`: Analyzes student chat transcripts and compiles structured review worksheets.
- **PDF Generation**: Client-side dynamic PDF compilation via `jspdf` (code-split on demand).
- **Document Q&A**: Client-side document & PDF parsing via `pdfjs-dist` (avoids Edge Function memory bottlenecks).
- **i18n & Accessibility**: Full RTL/LTR support (Arabic, English, French).

---

## 1. Quickstart & Local Development

### Prerequisites
- Node.js 18+ (tested on Node v20/v24)
- npm 9+
- Supabase CLI (`npx supabase`)

### Installation & Run

1. Clone or navigate to the repository:
   ```bash
   cd Rihla
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables:
   Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   Add your Supabase project URL and anon public key:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
   ```

4. Start the Vite development server:
   ```bash
   npm run dev
   ```

---

## 2. Supabase Setup & Database Migrations

### A. Link Supabase CLI
Link your local environment to your remote Supabase project:
```bash
npx supabase link --project-ref your-project-ref
```

### B. Apply Migrations
Push database schema, RLS policies, parental consent triggers, and rate limiting:
```bash
npx supabase db push
```

The database includes:
- `profiles`: Child-safe profile metadata (`display_name`, `grade_level`, `consent_verified`).
- `quizzes`: Adaptive quiz results and IRT theta ability estimates.
- `chat_sessions` & `chat_messages`: Multi-turn conversational learning threads.
- `study_guides`: Downloadable summaries compiled from chat sessions.
- `api_rate_limits`: Atomic rate limiting function (`check_rate_limit`) preventing API abuse.
- Security triggers: `handle_new_user` and `handle_user_email_confirmed` to enforce parental consent verification at the database level.

---

## 3. Configuring Supabase Secrets for Edge Functions

Edge Functions require API secrets for OpenAI and Google Safe Search.

### Option A: Via Supabase CLI
```bash
npx supabase secrets set \
  OPENAI_API_KEY="sk-..." \
  GOOGLE_SAFE_SEARCH_API_KEY="AIzaSy..." \
  GOOGLE_SAFE_SEARCH_CX="0123456789..."
```

### Option B: Via Supabase Cloud Dashboard
1. Go to your **Supabase Dashboard** &rarr; Select your project.
2. Navigate to **Project Settings &rarr; Edge Functions &rarr; Secrets**.
3. Add the following keys:
   - `OPENAI_API_KEY`: Your OpenAI API key.
   - `GOOGLE_SAFE_SEARCH_API_KEY`: Google Cloud API Key with **Custom Search API** enabled.
   - `GOOGLE_SAFE_SEARCH_CX`: Google Programmable Search Engine ID (from [cse.google.com](https://cse.google.com)).
   - *(Optional)* `OPENAI_CHAT_MODEL`: `gpt-4o-mini` (default).

---

## 4. Deploying Edge Functions

Deploy all 3 functions to Supabase Cloud:
```bash
npx supabase functions deploy ai-tutor
npx supabase functions deploy safe-search
npx supabase functions deploy generate-study-guide
```

For local testing:
```bash
npx supabase functions serve --env-file ./supabase/.env.example
```

---

## 5. Supabase Email Confirmation & Onboarding Setup

To enforce parental consent verification:
1. In the Supabase Dashboard, go to **Authentication &rarr; Providers &rarr; Email**.
2. Turn **"Confirm email"** to **ON**.
3. Under **Authentication &rarr; URL Configuration**, add your application domains to **Redirect URLs**:
   - Development: `http://localhost:5173/**`
   - Production: `https://your-production-domain.com/**`
4. When parents sign up, they are guided to a child-safe *"Check your email"* verification screen with resend capabilities. When the parent clicks the verification link in their email, the `on_auth_user_email_confirmed` database trigger stamps `consent_verified = true` and unlocks the platform.

---

## 6. Frontend Production Deployment

### Build Verification
```bash
npm run typecheck
npm run lint
npm run build
```

### Deploy to Vercel
1. Install Vercel CLI or connect via GitHub:
   ```bash
   npm i -g vercel
   vercel
   ```
2. Configure Environment Variables in Vercel:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
3. SPA routing is already configured via [`vercel.json`](./vercel.json).

### Deploy to Netlify
1. Connect repository to Netlify or use CLI:
   ```bash
   netlify deploy --prod
   ```
2. Set build command to `npm run build` and publish directory to `dist`.
3. SPA routing is already configured via [`netlify.toml`](./netlify.toml).

---

## 7. Child Safety & Pedagogy Principles

1. **Socratic Guidance**: Never hands out answers directly. Breaks complex problems down into step-by-step thinking questions.
2. **IRT Adaptive Scaling**: Adjusts question difficulty and tutor vocabulary dynamically based on the child's estimated ability level ($\theta$).
3. **Safety Guardrails**: Dual-layer OpenAI moderation blocks inappropriate queries before LLM inference.
4. **Verified Parental Consent**: Designed in compliance with COPPA and GDPR Art. 8 principles; stores no sensitive child identifiers.

---

## License
MIT &copy; 2026 Rihla. Built with care for young learners.
