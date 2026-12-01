# JANSETU AI — CM Helpline 181 Root-Cause Intelligence & Repeat-Complaint Prevention

**Tagline:** *From Complaints to Prevention.*

JANSETU AI is an AI-powered preventive governance platform built for the **CM Helpline 181 (Government of Madhya Pradesh)** ecosystem. Rather than treating every grievance as an isolated ticket to be closed, JANSETU AI detects recurring service failures, groups complaints into explainable root-cause clusters, monitors resolution quality, raises early statistical spike warnings, and tracks human-approved preventive interventions from proposal through outcome evaluation.

> **Demonstration Data Notice:** The default dataset (3,000 seeded records: 2,800 operational + 200 held-out evaluation) is **synthetic demonstration data**. It is never represented as official CM Helpline 181 production statistics. All AI classifications, clusters, and recommendations are strictly advisory and require human officer review.

---

## Architecture & Data Flow

```mermaid
flowchart LR
    U[Citizen / Officer Input<br/>Hindi, English, Hinglish, Audio] --> PII[PII Redaction & Prompt-Injection Guard]
    PII --> API[Express REST API + Zod + Helmet/CORS/RateLimit]
    API --> ENG[Hybrid Intelligence Engine<br/>TF-IDF Cosine + Location/Service Grouping + Gemini]
    API --> STORE[(Persistent Store<br/>runtime-store.json / Firestore)]
    ENG --> CLU[Root-Cause Clusters & Repeat Links]
    ENG --> ALT[Rolling-Baseline Early Warning Alerts]
    CLU --> ACT[Preventive Action Center<br/>Human Approval Required]
    ACT --> TRK[Intervention Tracker & Before/After Metrics]
    API --> UI[React + Vite + Tailwind Bilingual UI<br/>15 Pages + Guided Judge Demo]
```

See [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) for full database/store schema, security controls, and API documentation, and [docs/github-actions-ci.yml](./docs/github-actions-ci.yml) for the GitHub Actions CI template.

---

## Local Setup & Commands

Requires **Node.js 20+** (tested on Node v22 LTS).

```bash
npm install
cp .env.example .env
npm run dev
```

- Frontend Vite dev server: `http://localhost:5173`
- Backend Express API server: `http://localhost:4000`
- Zero paid API keys are required for the full synthetic-data demonstration.

### Verification Commands

```bash
npm run lint
npm run typecheck
npm run test
npm run test:coverage
npm run build
```

---

## Environment Variables (`.env.example`)

| Variable | Side | Purpose |
| --- | --- | --- |
| `PORT` | Server | Express API port (default `4000`) |
| `CORS_ORIGIN` | Server | Comma-separated allowed browser origins |
| `DEMO_MODE` | Server | `true` for zero-login synthetic demo; `false` requires officer token for writes |
| `OFFICER_API_TOKEN` | Server | Required header (`X-Officer-Token`) for protected production writes |
| `GEMINI_API_KEY` | Server only | Google Gemini API key for live structured analysis & grounded assistant |
| `GEMINI_MODEL` | Server | Default `gemini-2.5-flash` |
| `VITE_GOOGLE_MAPS_API_KEY` | Client | Optional HTTP-referrer-restricted Google Maps JS API key |
| `GOOGLE_CLOUD_SPEECH_API_KEY` | Server only | Optional Google Cloud Speech-to-Text REST key |
| `GOOGLE_CLOUD_TRANSLATE_API_KEY` | Server only | Optional Google Cloud Translation key |
| `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` | Server only | Optional Firebase Firestore service account |
| `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID` | Client | Optional Firebase Auth client configuration |

---

## Key Capabilities (15 Functional Pages + Guided Demo)

1. **Executive Dashboard** — 12 dynamically calculated KPIs, weekly/department/district charts with accessible data-table toggles, global filters, and drill-down.
2. **Grievance Explorer** — Bilingual search, sorting, pagination, CSV/JSON validated import with per-row error reporting, manual demo entry, and de-identified export.
3. **AI Grievance Analyzer** — Hindi, English, Hinglish, and mixed-language analysis with pre-AI PII redaction, duplicate matching, uncertainty notes, and consent-based voice intake.
4. **Root-Cause Intelligence** — Bilingual clustering, relationship graph, and officer controls (Accept, Reject, Correct, Merge, Split + Audit History).
5. **Repeat Complaint Detection** — Adjustable similarity threshold separating exact duplicates, near-duplicates, reopened cases, shared service failures, and chronic issues.
6. **Geospatial Intelligence** — District-level Madhya Pradesh hotspot visualization with `<5` small-group privacy suppression and Google Maps / local SVG fallback indicator.
7. **Emerging Trends & Alerts** — Moving-average spike detection (`>=5` sample minimum) with acknowledge/review/dismiss/create-intervention actions.
8. **Resolution Quality Monitor** — Reopening rate, repeat-after-closure heuristic flags, SLA compliance, and human review queue.
9. **Preventive Action Center** — Converts clusters into advisory interventions with expected outcomes and success metrics.
10. **Intervention Tracker** — 7-stage lifecycle (`Proposed` to `Closed`), visual timeline, evidence notes, and comparable before/after metrics.
11. **AI Intelligence Assistant** — Grounded bilingual Q&A citing actual record & cluster IDs with prompt-injection defense.
12. **Reports & Analytics** — 9 report templates with lightweight PDF export, CSV export, print layout, and `SYNTHETIC DEMONSTRATION REPORT` watermark.
13. **Officer Feedback** — Human-in-the-loop correction audit store without misleading auto-retrain claims.
14. **Model Evaluation & Impact** — Held-out 200-record split metrics (Macro-F1, Precision, Recall, Confusion Matrix), Pilot Deployment Plan, and Judge Engineering Evidence.
15. **Data Governance & Settings** — Guardrails, live PII redaction tester, retention controls, audit log, and transparent Google Services integration status.

Click **Experience JANSETU AI** in the top navigation bar for a 2–3 minute 9-step interactive judge walkthrough.

---

## Pilot Deployment Plan & Known Limitations

- **Recommended Pilot:** 1 department across 3–5 districts for 8–12 weeks in **shadow mode** using authorized, de-identified historical data without modifying official CM Helpline 181 ticket states.
- **Known Limitations:**
  - Default metrics reflect a seeded synthetic 3,000-record dataset rather than live CM Helpline 181 production data.
  - Without `GEMINI_API_KEY`, AI analysis and assistant responses use deterministic bilingual TF-IDF/heuristic fallbacks.
  - Without `VITE_GOOGLE_MAPS_API_KEY`, Geospatial Intelligence uses the offline Madhya Pradesh district SVG map.
  - Officer feedback is logged for evaluation and audit; automatic online model retraining is not implemented.

---

## Production Deployment (Vercel / Node)

1. Set environment variables in your hosting provider (`NODE_ENV=production`, `DEMO_MODE=false` + `OFFICER_API_TOKEN` for protected environments, and any live Google keys).
2. Run `npm run build` (outputs client bundle to `dist/` and compiled server to `dist-server/`).
3. Start the production server via `npm start` or deploy `dist/` + API routes via `vercel.json`.
