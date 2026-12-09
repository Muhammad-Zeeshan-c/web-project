# Ace.IT — V2 Upgrade Roadmap (Audit, Harden, Optimize, Redesign & Extend)

## [x] ACHIEVEMENT 1 - "Inspector" (Audit) — UNLOCKED
- [x] Read and run the entire project, capture baseline metrics (bundle size, API timings, `npm audit`, `oxlint`, `npm test`)
- [x] Two-user isolation and unauthenticated-access probe results (`9/9` backend tests passing)
- [x] Write `AUDIT_REPORT.md` and present it
- [ ] Present feature catalog + recommendation; WAIT for user approval before coding

## [ ] ACHIEVEMENT 2 - "Guardian" (Security & Auth)
- [ ] Upgrade `multer` to `2.x`, patch `zod` / `react-router-dom` audit advisories
- [ ] Add `authLimiter` on `/api/auth/session` and `Cache-Control: no-store` on protected routes
- [ ] Add PDF page-count / PDF-bomb guard (`numpages <= 25`) in `pdfService.js`
- [ ] Re-verify two-user isolation, 401, and token tests

## [ ] ACHIEVEMENT 3 - "Speedster" (Performance)
- [ ] Add `compression` (gzip) middleware + cache headers on `/api/config/costs`
- [ ] Add SHA-256 `(cvText + jd + model)` analysis caching in `analysisService.js`
- [ ] Memoize `AuthContext` provider value + dynamic import `exportPdf.js` on click
- [ ] Re-measure bundle size, API timings, and record before/after numbers

## [ ] ACHIEVEMENT 4 - "Designer" (Premium SaaS UI)
- [ ] Design tokens + Tailwind theme + Light/Dark mode (`ThemeToggle`)
- [ ] Standardized UI component library (`components/ui/`) + Toast system + Skeletons
- [ ] Redesign Navbar, Home, Login, Analyze, ATS Result, Interview Setup/Question, Report, History
- [ ] Remove `oxlint` unused-import warnings, a11y & responsive pass

## [ ] ACHIEVEMENT 5 - "Founder" (Business Layer)
- [ ] Write `BUSINESS_CASE.md`
- [ ] Pricing page & Token Store (`F7`) with test-mode checkout & idempotent ledger credits

## [ ] ACHIEVEMENT 6 - "Innovator" (Selected New Features)
- [ ] Feature 1: *(awaiting user selection)*
- [ ] Feature 2: *(awaiting user selection)*
- [ ] Feature 3: *(awaiting user selection)*
- [ ] Feature 4: *(awaiting user selection)*

## [ ] ACHIEVEMENT 7 - "Presenter" (Submission Ready)
- [ ] Update `README.md`, API docs, and test results summary
- [ ] Write `DEMO_SCRIPT.md` and `VIVA_QA.md`
- [ ] Full end-to-end verification & final security checklist
