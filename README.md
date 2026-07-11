# GrowEasy — AI-Powered CSV Importer

Import CRM leads from **any** CSV format. Upload a spreadsheet with arbitrary
column names and layout — a Facebook export, Google Ads dump, Excel sheet, real
estate CRM export, or a hand-made file — and an LLM (Google Gemini) intelligently
maps the columns into the fixed GrowEasy CRM schema.

> The challenge isn't parsing CSV. It's mapping unknown column names, layouts, and
> structures into a fixed schema **accurately** — including messy, ambiguous, and
> multi-value data.

**Live app:** https://ai-csv-importer-seven.vercel.app
**Backend API:** https://ai-csv-importer-tudg.onrender.com

> ⚠️ The backend runs on Render's free tier, which sleeps after ~15 min of
> inactivity. The first request after a sleep takes ~30–50s to wake the service;
> subsequent requests are fast.

Built and maintained by [Ishan Ganguly](https://github.com/Ishan007-bot).

---

## How it works

```
┌─────────── Frontend (Next.js) ───────────┐      ┌──── Backend (Express) ────┐
│ 1. Upload CSV (drag & drop / picker)      │      │                           │
│ 2. Parse client-side (papaparse) → preview│      │                           │
│ 3. Confirm ───────── POST /api/import ────┼─────▶│ 4. Batch rows (20/batch)  │
│ 4. Render result (imported / skipped)  ◀──┼──────│ 5. Gemini field-mapping   │
└───────────────────────────────────────────┘  JSON│ 6. Validate + skip rules  │
                                                     └───────────────────────────┘
```

- **No AI runs on upload.** The browser only parses and previews the CSV.
- AI extraction fires **only after the user clicks Confirm**.
- Hard rules (skip logic, enum values, date formats, CSV safety) are enforced in
  **code** — never left to the model — so correctness doesn't depend on the LLM
  behaving perfectly.

---

## Design decisions worth calling out

**The AI maps; the code enforces.** The prompt ([`backend/src/ai/prompt.ts`](backend/src/ai/prompt.ts))
does the intelligent column→field mapping. But every hard rule is re-checked in
[`backend/src/crm/validate.ts`](backend/src/crm/validate.ts): invalid `crm_status`/
`data_source` values are coerced to `""`, dates are normalized to a
`new Date()`-parseable ISO string, newlines are escaped to `\n` so each record
stays one valid CSV row, and any record with no email **and** no mobile is skipped.

**Batching + retry + key rotation.** Rows are sent in batches of 20. A failed
batch retries with backoff; if a Gemini key hits a rate-limit/quota error, the
extractor rotates to a fallback key (up to 3, ideally from different projects).
A batch that fails everything is recorded as *skipped with a reason* rather than
sinking the whole import.

**Multi-value handling.** If a row has multiple emails or phones, the first is
used and the rest are appended to `crm_note` (e.g. `Other emails: …`).

---

## Project structure

```
.
├── backend/                 Node + Express + TypeScript
│   └── src/
│       ├── index.ts         app, CORS, error handling, /health
│       ├── config.ts        env, key rotation, CORS origins
│       ├── routes/import.ts POST /api/import
│       ├── ai/
│       │   ├── prompt.ts     the field-mapping prompt
│       │   └── extract.ts    Gemini call, batching, retry, key rotation
│       └── crm/
│           ├── schema.ts     CRM types + allowed enums
│           └── validate.ts   skip rules, date/enum/newline normalization
├── frontend/                Next.js (App Router) + TypeScript + Tailwind
│   ├── app/                 4-step flow, design system
│   ├── components/          UploadZone, PreviewTable, ResultView, overlays, ui/
│   └── lib/                 parseCsv, api client, csv export, types
└── render.yaml              backend deploy config
```

---

## Running locally

Requires **Node 20+**. You'll need at least one free Gemini API key from
[Google AI Studio](https://aistudio.google.com/apikey).

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env        # then paste your GEMINI_API_KEY
npm run dev                 # http://localhost:4000
```

### 2. Frontend (in a second terminal)

```bash
cd frontend
npm install
cp .env.example .env.local  # NEXT_PUBLIC_API_URL=http://localhost:4000
npm run dev                 # http://localhost:3000
```

Open **http://localhost:3000**, drop in a CSV, and hit **Confirm & extract**.

### Or run everything with Docker

Runs both services with one command — no local Node needed.

```bash
cp .env.docker.example .env   # then paste your GEMINI_API_KEY
docker compose up --build
```

Frontend → **http://localhost:3000**, backend → **http://localhost:4000**. The
frontend waits for the backend's health check before starting. (The frontend
image bakes in `NEXT_PUBLIC_API_URL=http://localhost:4000` at build time via a
compose build arg.)

### Environment variables

**Backend** (`backend/.env`)

| Variable | Required | Default | Notes |
|---|---|---|---|
| `GEMINI_API_KEY` | ✅ | — | Primary Gemini key |
| `GEMINI_API_KEY_2` | | — | Fallback key (rotated on rate-limit) |
| `GEMINI_API_KEY_3` | | — | Fallback key |
| `GEMINI_MODEL` | | `gemini-flash-latest` | Override if your project has a specific quota |
| `CORS_ORIGIN` | | `http://localhost:3000` | Comma-separated allowed origins; `*` allows all |
| `BATCH_SIZE` | | `20` | Rows per AI batch |
| `PORT` | | `4000` | |

**Frontend** (`frontend/.env.local`)

| Variable | Required | Default |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | ✅ | `http://localhost:4000` |

---

## Tests

```bash
cd backend && npm test
```

19 unit tests cover the validation layer (skip logic, date normalization,
newline escaping, enum coercion) and the batching/rate-limit helpers.

---

## CRM schema

**Fields:** `created_at`, `name`, `email`, `country_code`,
`mobile_without_country_code`, `company`, `city`, `state`, `country`,
`lead_owner`, `crm_status`, `crm_note`, `data_source`, `possession_time`,
`description`

**Allowed `crm_status`:** `GOOD_LEAD_FOLLOW_UP`, `DID_NOT_CONNECT`, `BAD_LEAD`,
`SALE_DONE`

**Allowed `data_source`:** `leads_on_demand`, `meridian_tower`, `eden_park`,
`varah_swamy`, `sarjapur_plots` (else blank)

---

## Deployment

**Backend → Render**
1. New → Blueprint, point at this repo (reads `render.yaml`), or create a Web
   Service with root dir `backend`, build `npm install && npm run build`,
   start `npm start`.
2. Set env vars: `GEMINI_API_KEY` (+ optional fallbacks), and `CORS_ORIGIN` =
   your Vercel URL.

**Frontend → Vercel**
1. Import the repo, set the **root directory to `frontend`**.
2. Set `NEXT_PUBLIC_API_URL` = your Render backend URL.

After both are live, make sure the backend's `CORS_ORIGIN` matches the Vercel
domain.

---

## Tech stack

Next.js · TypeScript · Tailwind CSS · Node · Express · Google Gemini · papaparse · Vitest
