# GrowEasy — AI-Powered CSV Importer

An AI-powered CSV importer that extracts CRM lead information from **any** valid CSV
format. Upload a CSV with arbitrary column names and layout; the system uses an LLM
(Google Gemini) to intelligently map the columns into the GrowEasy CRM schema.

> The challenge is not parsing CSV — it's mapping unknown column names, layouts, and
> structures to a fixed CRM schema accurately.

## Architecture

```
frontend/  Next.js + TypeScript + Tailwind   (upload → preview → confirm → result)
backend/   Node + Express + TypeScript        (parse → batch → Gemini → validate → JSON)
```

- **No AI runs on upload.** The frontend parses and previews the CSV client-side.
- AI extraction fires only after the user clicks **Confirm**.
- Skip logic (records with no email AND no phone) is enforced in **code**, not left to the model.

## Project structure

```
groweasy/
├── backend/
│   └── src/
│       ├── index.ts          Express app, CORS, error handling
│       ├── config.ts         env + batch size
│       ├── routes/           POST /api/import
│       ├── ai/               prompt + Gemini extraction (batching, retry)
│       └── crm/              CRM schema, enums, validation, skip rules
└── frontend/
    ├── app/                  pages (4-step flow)
    ├── components/           UploadZone, PreviewTable, ResultView, ui/
    └── lib/                  client CSV parsing, API client
```

## Setup

### Backend
```bash
cd backend
npm install
cp .env.example .env      # then add your GEMINI_API_KEY
npm run dev               # http://localhost:4000
```

Get a free Gemini API key at https://aistudio.google.com/apikey

### Frontend
```bash
cd frontend
npm install
cp .env.example .env.local # NEXT_PUBLIC_API_URL=http://localhost:4000
npm run dev                # http://localhost:3000
```

## CRM Fields

`created_at`, `name`, `email`, `country_code`, `mobile_without_country_code`,
`company`, `city`, `state`, `country`, `lead_owner`, `crm_status`, `crm_note`,
`data_source`, `possession_time`, `description`

Allowed `crm_status`: `GOOD_LEAD_FOLLOW_UP`, `DID_NOT_CONNECT`, `BAD_LEAD`, `SALE_DONE`

Allowed `data_source`: `leads_on_demand`, `meridian_tower`, `eden_park`, `varah_swamy`, `sarjapur_plots` (else blank)

## Deployment

- **Backend** → Render (Node web service)
- **Frontend** → Vercel (`NEXT_PUBLIC_API_URL` → deployed backend URL)

_Deployment URLs added once live._
