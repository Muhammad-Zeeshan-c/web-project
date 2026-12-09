# Ace.IT — Comprehensive Codebase, Security, Performance & UI Audit Report

**Date:** 2026-12-08  
**Project:** Ace.IT (ATS Resume Analyzer + AI Interview Preparer)  
**Stack:** React 19 (JSX) + Vite 8 + Tailwind CSS v4 + Firebase Auth (Google) | Node.js + Express 4 + MongoDB (Mongoose) + Firebase Admin SDK + OpenRouter AI

---

## 1. Executive Summary & Category Health Scores

| Category | Score | Summary |
|---|---:|---|
| **Architecture & MVC** | 9.0 / 10 | Clean `routes -> middleware -> controllers -> services -> models` layering; thin controllers; centralized error handling. |
| **Authentication & Data Isolation** | 9.0 / 10 | Router-level `verifyFirebaseToken`, `userId`-scoped queries, uniform `404` on foreign IDs, hidden rubrics while `in_progress`, 9/9 backend tests passing. |
| **Input & Upload Security** | 7.5 / 10 | Strict Zod schemas, `mongoSanitize`, `%PDF` magic bytes, memory storage. Needs `multer` 2.x / `zod` / `react-router` audit patches, tighter auth rate limit, and PDF page-count/bomb guard. |
| **Performance & AI Latency** | 6.5 / 10 | Route code-splitting & `updateOne` already added, but **no gzip compression**, **no AI result caching** (repeat CV+JD re-calls OpenRouter ~30s), and **unmemoized `AuthContext` provider value**. |
| **UI/UX & Accessibility** | 6.5 / 10 | Clean light UI, but **no Dark Mode**, **no standardized `components/ui/` design system**, no Toast system, and 2 unused imports flagged by `oxlint`. |
| **Entrepreneurial & Submission Readiness** | 5.0 / 10 | Core product works, but lacks `BUSINESS_CASE.md`, Pricing/Token Store, `DEMO_SCRIPT.md`, `VIVA_QA.md`, and high-impact SaaS tools (Job Match, Skill Gap, Tracker, Progress Dashboard). |

---

## 2. Architecture & Data Flow Summary

- **ATS Analysis Flow:** `Analyze.jsx` (`multipart/form-data`, PDF <= 5 MB) → `aiLimiter` → `uploadSinglePdf` (Multer memory) → `verifyPdfMagicBytes` (`%PDF`) → `validate(analyzeBodySchema)` → `requireTokens(50)` → `analysisService.runAtsAnalysis`: extracts text via `pdf-parse` (rejects `< 80` chars before charging) → calls OpenRouter (`callJsonCompletion` + `atsAnalysisSchema`) → atomically deducts `50` tokens (`findOneAndUpdate` with `$gte`) → saves `ResumeAnalysis` (no raw PDF stored) → returns JSON → `AnalyzeResult.jsx` renders `ScoreRing` + client-side `jsPDF` export.
- **Interview Prep Flow:** `InterviewSetup.jsx` (new PDF or `analysisId`) → `interviewService.startInterviewSession`: loads `UserMemory` (`askedQuestions`, `weakTopics`, `memorySummary`) → generates `N` questions in 1 OpenRouter call → filters duplicates → atomically deducts `N × 15` tokens → saves `InterviewSession` (`in_progress`) → `InterviewQuestion.jsx` saves each Text/Voice answer via `InterviewSession.updateOne` → `finishSession` batch-evaluates all answered questions (`<= 8` per call), computes overall + dimension/category averages, updates `UserMemory`, and `InterviewReport.jsx` renders Recharts Radar + Bar charts.

---

## 3. Baseline Metrics (Measured)

- **Backend Automated Tests (`npm test`):** **9 / 9 passing** (`tokenService.test.js`, `isolation.test.js`, `memoryService.test.js`, `validatorsAndJson.test.js`).
- **Frontend Production Build (`npm run build`):**
  - Initial entry chunk `dist/assets/index-Npar0_qp.js`: **449.59 kB** (`143.48 kB` gzip)
  - Lazy chunks: `AnalyzeResult` (`409.14 kB`), `InterviewReport` (`471.04 kB`), `html2canvas` (`199.40 kB`), `index.es` (`151.42 kB`)
  - Total CSS: **36.99 kB** (`7.39 kB` gzip)
- **API Timings (in-process Express baseline):**
  - `GET /api/health`: `200` in `24.9 ms` (server) / `166.6 ms` (first fetch)
  - `GET /api/config/costs`: `200` in `1.8 ms`
  - `GET /api/user/me` (no token): `401` in `5.2 ms`
  - AI Calls (`nvidia/nemotron-3.5-super-vl:free`): **~28–46 seconds** per call
- **Linter (`frontend/npm run lint` via `oxlint`):** 0 errors, **2 warnings** (unused imports).
- **`npm audit` Vulnerabilities:**
  - `backend/`: **9 total** (`1 high` in `zod`, `8 moderate` including `multer 1.x` warning)
  - `frontend/`: **7 total** (`1 critical` in `cross-spawn` dev/transitive, `6 high` in `react-router` / `react-router-dom` and `@grpc/grpc-js` under `firebase`)
- **Git Secret Scan (`git log --all --stat`):** **0** `.env` or service-account JSONs ever committed.
- **Lighthouse:** Not run in this session because Chrome remote debugging (`DevToolsActivePort`) is not enabled on the host; will be captured once Chrome remote debugging is enabled or run manually in Chrome DevTools.

---

## 4. Detailed Findings Table

| ID | Severity | Category | File : Line | Problem | Recommended Fix | Effort |
|---|---|---|---|---|---|---|
| **SEC-01** | **High** | Security / Deps | `backend/package.json:19` & `23` | `multer@^1.4.5-lts.1` (deprecated 1.x with known DoS CVEs) and `zod` (`high` advisory) flagged by `npm audit`. | Upgrade `multer` to `2.x` and `zod` to latest patched `3.24+`/`3.25+`; run `npm audit` in `frontend/` for `react-router-dom`. | S |
| **SEC-02** | **Medium** | Auth / Rate Limit | `backend/src/routes/authRoutes.js:6` | `/api/auth/session` only uses `generalLimiter` (300 req / 15 min) rather than a dedicated tighter auth limiter. | Add `authLimiter` (e.g. 30 req / 15 min) on `/api/auth/session`. | S |
| **SEC-03** | **Medium** | Upload / PDF | `backend/src/services/pdfService.js:11` | No explicit page-count check (`parsed.numpages`) or timeout around `pdfParse` for malformed/PDF-bomb inputs. | Reject PDFs with `numpages > 25` and wrap parse cleanly. | S |
| **SEC-04** | **Medium** | Security / Headers | `backend/src/app.js:20` | Default `helmet()` used without explicit `Cache-Control: no-store` on sensitive user API responses. | Add `no-store` header middleware on protected `/api` routes. | S |
| **PERF-01** | **High** | AI Latency | `backend/src/services/analysisService.js:31` | Re-analyzing the exact same CV text + Job Description re-runs a ~30s OpenRouter call every time. | Cache `ResumeAnalysis` by SHA-256 hash of `(cvText + jd + model + promptVersion)` for instant `<100ms` repeat hits (document token policy clearly). | M |
| **PERF-02** | **Medium** | Backend / HTTP | `backend/src/app.js:18` | No `compression` (gzip) middleware on Express JSON responses; no `Cache-Control` on `/api/config/costs`. | Add `compression()` middleware and `public, max-age=300` on `/api/config/costs`. | S |
| **PERF-03** | **Medium** | Frontend / React | `frontend/src/context/AuthContext.jsx:89` | `AuthContext.Provider` `value` object is recreated on every render, causing all `useAuth()` consumers to re-render. | Wrap provider `value` in `useMemo`. | S |
| **PERF-04** | **Low** | Frontend / Bundle | `frontend/src/utils/exportPdf.js:1` | `jspdf` pulls `html2canvas` (`199 kB`) + `purify` (`30 kB`) into `AnalyzeResult` chunk; `exportPdf.js` can be dynamically imported on click. | `const { exportAtsReportPdf } = await import('../utils/exportPdf')` on button click. | S |
| **UI-01** | **Medium** | UI/UX / Theme | `frontend/src/index.css:1-74` | Light-mode only; no CSS theme variables, no Dark Mode toggle, and no shared `components/ui/` primitives (Button, Card, Modal, Toast, Skeleton). | Build a Tailwind v4 + CSS variable design system with Light/Dark mode (`ThemeToggle`) and `components/ui/`. | L |
| **QUAL-01** | **Low** | Code Quality | `frontend/src/pages/InterviewReport.jsx:18` & `InterviewSetup.jsx:7` | 2 unused icon imports (`CheckCircle2`, `FileText`) reported by `oxlint`. | Remove unused imports. | S |
| **QUAL-02** | **Low** | AI Edge Case | `frontend/src/pages/Analyze.jsx` / `InterviewSetup.jsx` | Non-English CV text is accepted without warning; `pdfService.js` works for UTF-8 text but prompt should explicitly instruct English JSON output. | Note language handling in prompt & UI helper text. | S |

---

## 5. What Is Already Done Well
- **Strict MVC Separation:** Thin controllers, business logic isolated in `services/`, centralized `errorHandler.js` that never leaks stack traces.
- **Strong Auth & IDOR Protection:** Router-level `verifyFirebaseToken` guard, identity strictly from verified Firebase token, every DB query scoped by `userId` returning uniform `404` on foreign IDs, verified by automated two-user isolation tests (`9/9` passing).
- **Atomic Token Economy:** `findOneAndUpdate({ _id, tokens: { $gte: cost } })` prevents double-spend under concurrency, tokens are only deducted after AI success, and `TokenTransaction` maintains an audit ledger.
- **Prompt Injection & XSS Safety:** Untrusted CV/JD/answer blocks are delimited (`<UNTRUSTED_CV>` etc.), AI outputs are Zod-validated, and React renders plain text with zero `dangerouslySetInnerHTML`.
- **Batch Interview Evaluation & Lazy Loading:** Answers save via single `updateOne`, all answers are batch-evaluated at finish, and routes are code-split via `React.lazy`.
