# JANSETU AI — Architecture, Schema, Security & Accessibility Reference

## 1. Layered Architecture

- **Shared Domain (`shared/`)**: Strict TypeScript models (`types.ts`), Madhya Pradesh district & CM Helpline 181 service taxonomy (`constants.ts`), PII redaction & prompt-injection sanitization (`redaction.ts`), RFC-4180 formula-safe CSV parser (`csv.ts`), seeded 3,000-record generator (`dataset.ts`), and deterministic bilingual NLP/clustering/statistics engine (`intelligence.ts`).
- **Backend API (`server/`)**: Express 4 + TypeScript (`NodeNext`), `helmet` CSP headers, origin-allowlisted `cors`, `express-rate-limit`, Zod payload validation (`validators/schemas.ts`), officer token auth middleware (`middleware/security.ts`), file-backed persistent store (`repositories/store.ts`), and server-side Google SDK/REST integration (`services/googleServices.ts`).
- **Frontend (`src/`)**: React 18 + Vite + TypeScript strict mode, Tailwind CSS light/dark command-center theme, TanStack Query caching, lazy route splitting across 15 pages, Recharts visualizations with accessible data-table toggles, and `jsPDF` report generation.

## 2. Core Data Store Schema (`PersistentStoreState`)

- `grievances: GrievanceRecord[]` — 2,800 operational + 200 isolated `evaluation` split records; stores `redactedDescription` (never raw citizen PII), taxonomy codes, repeat/reopen flags, and quality signals.
- `clusters: RootCauseCluster[]` — Grouped bilingual root-cause clusters with `reviewStatus` and immutable `correctionHistory`.
- `alerts: EmergingAlert[]` — Rolling 7-day vs 4-week baseline spike alerts with minimum sample threshold (`>= 5`).
- `recommendations: PreventiveRecommendation[]` — Advisory interventions linked to clusters.
- `interventions: InterventionRecord[]` — 7-stage tracked interventions (`Proposed` -> `Closed`) with comparable before/after windows and transition history.
- `feedback: OfficerFeedbackItem[]` — Human-in-the-loop accept/reject/correct audit log.
- `governance: GovernanceSettings` & `auditLogs: AuditLogEntry[]` — Retention days, suppression threshold, and security audit trail.

## 3. REST API Endpoints

- `GET /api/health` — Service health & record count
- `GET /api/dashboard` — Filtered KPIs, trends, distributions, and bilingual briefing
- `GET /api/grievances`, `POST /api/grievances`, `POST /api/grievances/import`, `GET /api/grievances/export`
- `POST /api/analyze` — Redacted bilingual grievance analysis
- `GET /api/clusters`, `GET /api/clusters/:id`, `POST /api/clusters/:id/action`
- `GET /api/repeats?threshold=0.72` — Adjustable repeat-link detection
- `GET /api/alerts`, `POST /api/alerts/:id/action`
- `GET /api/quality` — Resolution quality audit
- `GET /api/recommendations`, `POST /api/recommendations/:id/action`
- `GET /api/interventions`, `POST /api/interventions`, `PATCH /api/interventions/:id`
- `POST /api/assistant/chat` — Grounded officer intelligence Q&A
- `POST /api/speech/transcribe` — Consent-gated Speech-to-Text / text fallback
- `GET /api/feedback`, `POST /api/feedback`
- `GET /api/evaluation` — Held-out evaluation metrics
- `GET /api/integrations/status` — Real Google service verification state
- `GET /api/governance`, `PATCH /api/governance`, `GET /api/audit-logs`, `POST /api/demo/reset`

## 4. Security & Privacy Controls

1. API keys (`GEMINI_API_KEY`, `GOOGLE_CLOUD_*`, `FIREBASE_PRIVATE_KEY`) remain strictly server-side.
2. PII redaction masks Aadhaar, Indian mobile numbers, emails, bank accounts, IFSC codes, labeled citizen names, and house addresses before persistence or Gemini API submission.
3. Prompt-injection defense strips HTML tags and wraps grievance text inside `<untrusted_grievance_data>` delimiters.
4. CSV exports neutralize spreadsheet formula prefixes (`=`, `+`, `-`, `@`).
5. Production writes require `OFFICER_API_TOKEN` when `DEMO_MODE=false`.

## 5. Accessibility (WCAG 2.2 AA)

- Skip-to-content link, semantic `<header>`, `<nav>`, `<main>`, `<aside>` landmarks, `aria-modal` dialogs with `Escape` closing, `document.documentElement.lang` switching (`en`/`hi`), non-color-only status badges (icon + text), `prefers-reduced-motion` support, and keyboard-accessible data-table toggles for charts.
