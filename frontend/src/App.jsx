import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Loader } from './components/Loader';
import { Home } from './pages/Home';
import { Login } from './pages/Login';

// Lazy-load heavy pages (Recharts, jsPDF, etc.) so initial page load is minimal
const Analyze = lazy(() => import('./pages/Analyze').then((m) => ({ default: m.Analyze })));
const AnalyzeResult = lazy(() =>
  import('./pages/AnalyzeResult').then((m) => ({ default: m.AnalyzeResult }))
);
const InterviewSetup = lazy(() =>
  import('./pages/InterviewSetup').then((m) => ({ default: m.InterviewSetup }))
);
const InterviewQuestion = lazy(() =>
  import('./pages/InterviewQuestion').then((m) => ({ default: m.InterviewQuestion }))
);
const MockInterviewSetup = lazy(() =>
  import('./pages/MockInterviewSetup').then((m) => ({ default: m.MockInterviewSetup }))
);
const MockInterviewSession = lazy(() =>
  import('./pages/MockInterviewSession').then((m) => ({ default: m.MockInterviewSession }))
);
const InterviewReport = lazy(() =>
  import('./pages/InterviewReport').then((m) => ({ default: m.InterviewReport }))
);
const History = lazy(() => import('./pages/History').then((m) => ({ default: m.History })));
const JobTracker = lazy(() => import('./pages/JobTracker').then((m) => ({ default: m.JobTracker })));
const NotFound = lazy(() => import('./pages/NotFound').then((m) => ({ default: m.NotFound })));

const PageFallback = () => (
  <div className="min-h-screen flex items-center justify-center bg-slate-50">
    <Loader message="Loading..." />
  </div>
);

const App = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route
              path="/analyze"
              element={
                <ProtectedRoute>
                  <Analyze />
                </ProtectedRoute>
              }
            />
            <Route
              path="/analyze/result/:analysisId"
              element={
                <ProtectedRoute>
                  <AnalyzeResult />
                </ProtectedRoute>
              }
            />
            <Route
              path="/interview"
              element={
                <ProtectedRoute>
                  <InterviewSetup />
                </ProtectedRoute>
              }
            />
            <Route
              path="/interview/:sessionId/q/:questionNo"
              element={
                <ProtectedRoute>
                  <InterviewQuestion />
                </ProtectedRoute>
              }
            />
            <Route
              path="/mock-interview"
              element={
                <ProtectedRoute>
                  <MockInterviewSetup />
                </ProtectedRoute>
              }
            />
            <Route
              path="/mock-interview/:sessionId"
              element={
                <ProtectedRoute>
                  <MockInterviewSession />
                </ProtectedRoute>
              }
            />
            <Route
              path="/interview-report/:sessionId"
              element={
                <ProtectedRoute>
                  <InterviewReport />
                </ProtectedRoute>
              }
            />
            <Route
              path="/history"
              element={
                <ProtectedRoute>
                  <History />
                </ProtectedRoute>
              }
            />
            <Route
              path="/tracker"
              element={
                <ProtectedRoute>
                  <JobTracker />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
