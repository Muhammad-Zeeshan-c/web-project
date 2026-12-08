# Ace.IT — ATS Resume Analyzer & AI Interview Preparer

Ace.IT is a full-stack web application built with React (JSX) + Vite on the frontend and Node.js + Express + MongoDB on the backend.

## Features
- **Firebase Google Authentication**: Mandatory sign-in (`Authorization: Bearer <idToken>`) with automatic token verification via Firebase Admin SDK.
- **Token Economy**: 1,000 starter tokens granted once on account creation; ATS analysis costs **50 tokens**; mock interviews cost **15 tokens × question count**. Atomic MongoDB deduction prevents double-spend, with automatic refunds on AI/DB failure.
- **Mode 1 — ATS Resume Analyzer**: Upload a PDF CV (max 5 MB, `%PDF` signature & text-extractability verified before charging) + optional Job Description. Returns an ATS score, detected role & skills, strong points, prioritized missing keywords, formatting & compliance issues, actionable improvements, client-side PDF export, and one-click **Prepare for Interview** (reusing parsed CV text).
- **Mode 2 — Adaptive Mock Interview**: Choose Technical, HR, or Both (3–20 questions). Answer each question via **Text** or **Voice** (Web Speech API live transcription) with a strict one-mode-per-question lock, or **Skip**. Every answer is marked against a hidden server-side rubric. Final report includes Recharts analytics (dimension radar chart, per-question bar chart, category breakdown).
- **Agent Memory & History**: `UserMemory` tracks asked questions (normalized + SHA-256 hash) and weak/strong topics to prevent repeated questions and adapt future sessions. `/history` lists all past interviews and ATS analyses, with a **Delete My Data** privacy option.

## Project Structure
```
web-project/
├── ROADMAP.md
├── README.md
├── .gitignore
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── server.js
│   ├── src/
│   │   ├── app.js
│   │   ├── config/        (env, constants, db, firebase)
│   │   ├── controllers/   (auth, user, analyze, interview, history)
│   │   ├── middleware/    (verifyFirebaseToken, requireTokens, upload, validate, rateLimiter, errorHandler)
│   │   ├── models/        (User, TokenTransaction, ResumeAnalysis, InterviewSession, UserMemory)
│   │   ├── routes/        (authRoutes, userRoutes, analyzeRoutes, interviewRoutes, historyRoutes)
│   │   ├── services/      (aiService, promptService, pdfService, tokenService, analysisService, interviewService, memoryService, historyService)
│   │   ├── utils/         (ApiError, asyncHandler, logger, safeJsonParse, textHash)
│   │   └── validators/    (aiSchemas, requestSchemas)
│   └── tests/             (tokenService, isolation, memoryService, validatorsAndJson)
└── frontend/
    ├── .env.example
    ├── package.json
    └── src/
        ├── components/    (Logo, Navbar, Footer, FileDropzone, ScoreRing, ProtectedRoute, TokenBadge, Loader)
        ├── context/       (AuthContext)
        ├── hooks/         (useAuth, useSpeechRecognition)
        ├── layouts/       (MainLayout, DashboardLayout)
        ├── pages/         (Home, Login, Analyze, AnalyzeResult, InterviewSetup, InterviewQuestion, InterviewReport, History, NotFound)
        ├── services/      (firebase, api, authService, analyzeService, interviewService, historyService)
        ├── types/         (index.js constants)
        └── utils/         (exportPdf.js)
```

## Setup & Running Locally

### 1. Backend
```bash
cd backend
cp .env.example .env   # Fill in MongoDB URI, OpenRouter key/model, Firebase Admin credentials
npm install
npm run dev            # Starts API on http://localhost:5000
```

Run backend tests:
```bash
cd backend
npm test
```

### 2. Frontend
```bash
cd frontend
cp .env.example .env   # Fill in VITE_FIREBASE_* and VITE_API_BASE_URL
npm install
npm run dev            # Starts Vite dev server on http://localhost:5173
```

## Security & Privacy Highlights
- Every `/api` route (except `/api/health` and `/api/config/costs`) is guarded at the router level by `verifyFirebaseToken`.
- All database queries scope by `req.user.id`; cross-user access returns `404`.
- Hidden interview rubrics are stripped from API responses until a question is answered/skipped or the session is completed.
- Strict Zod schemas reject unknown fields (mass-assignment & NoSQL-injection protection) alongside `express-mongo-sanitize`, `helmet`, restricted CORS, and `express-rate-limit`.
- Raw PDFs are never saved to disk; only extracted text and structured results are stored.
