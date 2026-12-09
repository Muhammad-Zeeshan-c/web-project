import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Play,
  AlertCircle,
  Coins,
  Briefcase,
  Sparkles,
  Trash2,
  Clock,
  MessageSquarePlus,
} from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { FileDropzone } from '../components/FileDropzone';
import { useAuth } from '../hooks/useAuth';
import { INTERVIEW_MODES } from '../types';
import { listAnalyses, deleteAnalysis } from '../services/analyzeService';
import { startMockInterview } from '../services/mockInterviewService';

const COMMON_ROLES = [
  'Software Engineer',
  'Full Stack Developer',
  'Frontend Developer',
  'Backend Developer',
  'Data Scientist',
  'DevOps Engineer',
  'Product Manager',
];

export const MockInterviewSetup = () => {
  const navigate = useNavigate();
  const { tokens, costs, updateTokens } = useAuth();

  const [selectedAnalysisId, setSelectedAnalysisId] = useState('');
  const [pastAnalyses, setPastAnalyses] = useState([]);
  const [file, setFile] = useState(null);
  const [position, setPosition] = useState('Software Engineer');
  const [mode, setMode] = useState('both');
  const [jobDescription, setJobDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deletingCv, setDeletingCv] = useState(false);
  const [error, setError] = useState('');

  const costPerQuestion = costs.INTERVIEW_QUESTION_COST ?? 10;
  const maxPossibleQuestions = Math.min(20, Math.floor(tokens / costPerQuestion));
  const hasEnoughTokens = tokens >= costPerQuestion;
  const hasCvSource = Boolean(selectedAnalysisId || file);

  useEffect(() => {
    listAnalyses()
      .then((items) => setPastAnalyses(items || []))
      .catch(() => {});
  }, []);

  const handleStart = async (e) => {
    e.preventDefault();
    if (!hasCvSource || !position.trim() || !hasEnoughTokens || submitting) return;

    setError('');
    setSubmitting(true);
    try {
      const data = await startMockInterview({
        file: selectedAnalysisId ? null : file,
        analysisId: selectedAnalysisId || undefined,
        jobDescription,
        position: position.trim(),
        mode,
      });

      if (typeof data.tokensRemaining === 'number') {
        updateTokens(data.tokensRemaining);
      }
      navigate(`/mock-interview/${data.sessionId}`);
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Could not start mock interview.');
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-12">
        <div className="mb-6 sm:mb-8">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mb-2">
            Live Adaptive Mock Interview
          </h1>
          <p className="text-sm sm:text-base text-slate-500">
            The AI interviewer dynamically chooses questions (up to 20), sets a time limit per question, and asks follow-up questions if an answer needs clarification.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
          <div className="p-3.5 rounded-xl bg-white border border-slate-200 flex items-start gap-2.5">
            <Clock size={16} className="text-emerald-600 mt-0.5 flex-shrink-0" />
            <div className="text-xs text-slate-600">
              <strong className="text-slate-900 block">AI-Allocated Timer</strong>
              Auto-submits when time ends.
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-white border border-slate-200 flex items-start gap-2.5">
            <MessageSquarePlus size={16} className="text-emerald-600 mt-0.5 flex-shrink-0" />
            <div className="text-xs text-slate-600">
              <strong className="text-slate-900 block">Smart Follow-ups</strong>
              Asked only when answers are unclear.
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-white border border-slate-200 flex items-start gap-2.5">
            <Coins size={16} className="text-emerald-600 mt-0.5 flex-shrink-0" />
            <div className="text-xs text-slate-600">
              <strong className="text-slate-900 block">{costPerQuestion} Tokens / Question</strong>
              Auto-finishes with report if tokens run out.
            </div>
          </div>
        </div>

        <form onSubmit={handleStart} className="space-y-6">
          <div className="card p-6 space-y-4">
            <h2 className="text-sm font-semibold text-slate-800">1. Resume / CV Source</h2>

            {pastAnalyses.length > 0 && (
              <div>
                <label htmlFor="mock-past-cv" className="block text-xs font-medium text-slate-600 mb-1.5">
                  Pick a previously analyzed CV (optional)
                </label>
                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <select
                    id="mock-past-cv"
                    value={selectedAnalysisId}
                    onChange={(e) => {
                      setSelectedAnalysisId(e.target.value);
                      if (e.target.value) setFile(null);
                    }}
                    className="w-full min-w-0 sm:flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 focus:bg-white focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="">-- Upload a new PDF below --</option>
                    {pastAnalyses.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.fileName} ({a.detectedRole || 'CV'} • ATS {a.atsScore}/100)
                      </option>
                    ))}
                  </select>

                  {selectedAnalysisId && (
                    <button
                      type="button"
                      disabled={deletingCv || submitting}
                      onClick={async () => {
                        if (!window.confirm('Delete this saved CV analysis?')) return;
                        setDeletingCv(true);
                        setError('');
                        try {
                          await deleteAnalysis(selectedAnalysisId);
                          setPastAnalyses((prev) =>
                            prev.filter((item) => item.id !== selectedAnalysisId)
                          );
                          setSelectedAnalysisId('');
                        } catch (err) {
                          setError(
                            err.response?.data?.error?.message || 'Failed to delete saved CV.'
                          );
                        } finally {
                          setDeletingCv(false);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 size={14} />
                      {deletingCv ? 'Deleting...' : 'Delete'}
                    </button>
                  )}
                </div>
              </div>
            )}

            {!selectedAnalysisId && (
              <FileDropzone
                selectedFile={file}
                onFileSelected={(f) => {
                  setFile(f);
                  setError('');
                }}
                onClear={() => setFile(null)}
                disabled={submitting}
              />
            )}
          </div>

          <div className="card p-6 space-y-5">
            <h2 className="text-sm font-semibold text-slate-800">2. Interview Configuration</h2>

            <div>
              <label htmlFor="mock-position" className="block text-xs font-medium text-slate-600 mb-1.5">
                Position / Job Title
              </label>
              <div className="relative">
                <Briefcase size={16} className="absolute left-3.5 top-3 text-slate-400" />
                <input
                  id="mock-position"
                  type="text"
                  required
                  maxLength={120}
                  value={position}
                  onChange={(e) => setPosition(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-2.5 text-sm text-slate-800 focus:bg-white focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {COMMON_ROLES.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setPosition(r)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                      position === r
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-600 mb-2">Interview Mode</span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {INTERVIEW_MODES.map((m) => (
                  <button
                    key={m.value}
                    type="button"
                    onClick={() => setMode(m.value)}
                    className={`px-3 py-2.5 rounded-xl border text-sm font-semibold cursor-pointer ${
                      mode === m.value
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="mock-jd" className="block text-xs font-medium text-slate-600 mb-1.5">
                Job Description <span className="text-slate-400">(Optional)</span>
              </label>
              <textarea
                id="mock-jd"
                rows={4}
                maxLength={6000}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste a target job description..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          {!hasEnoughTokens && (
            <div className="flex items-center gap-2.5 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
              <AlertCircle size={18} className="flex-shrink-0" />
              <span>
                Insufficient tokens: at least <strong>{costPerQuestion}</strong> tokens are needed to start (available: {tokens}).
              </span>
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2.5 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              <AlertCircle size={18} className="flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="inline-flex items-center gap-2 text-sm text-slate-600">
              <Coins size={16} className="text-emerald-600" />
              <span>
                <strong>{costPerQuestion} tokens</strong> per question • Up to{' '}
                <strong>{maxPossibleQuestions}</strong> questions with current balance ({tokens})
              </span>
            </div>

            <button
              type="submit"
              disabled={!hasCvSource || !position.trim() || !hasEnoughTokens || submitting}
              className="btn-primary px-7 py-3 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? (
                <>
                  <Sparkles size={16} className="animate-spin" />
                  Preparing First Question...
                </>
              ) : (
                <>
                  <Play size={16} />
                  Start Mock Interview
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
};
