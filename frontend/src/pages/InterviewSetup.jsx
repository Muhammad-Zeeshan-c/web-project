import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Play,
  AlertCircle,
  Coins,
  Briefcase,
  CheckCircle2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { FileDropzone } from '../components/FileDropzone';
import { useAuth } from '../hooks/useAuth';
import { INTERVIEW_MODES } from '../types';
import { listAnalyses, deleteAnalysis } from '../services/analyzeService';
import { startInterview } from '../services/interviewService';

const COMMON_ROLES = [
  'Software Engineer',
  'Full Stack Developer',
  'Frontend Developer',
  'Backend Developer',
  'Data Scientist',
  'DevOps Engineer',
  'Product Manager',
];

export const InterviewSetup = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { tokens, costs, updateTokens } = useAuth();

  const prefilledAnalysisId = searchParams.get('analysisId') || '';
  const prefilledRole = searchParams.get('role') || '';

  const [selectedAnalysisId, setSelectedAnalysisId] = useState(prefilledAnalysisId);
  const [pastAnalyses, setPastAnalyses] = useState([]);
  const [file, setFile] = useState(null);
  const [position, setPosition] = useState(prefilledRole || 'Software Engineer');
  const [mode, setMode] = useState('both');
  const [count, setCount] = useState(5);
  const [jobDescription, setJobDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deletingCv, setDeletingCv] = useState(false);
  const [error, setError] = useState('');

  const costPerQuestion = costs.INTERVIEW_QUESTION_COST ?? 10;
  const maxAffordableQuestions = Math.max(3, Math.min(20, Math.floor(tokens / costPerQuestion)));
  const effectiveCount = Math.min(count, maxAffordableQuestions);
  const totalCost = effectiveCount * costPerQuestion;
  const hasEnoughTokens = tokens >= totalCost;

  useEffect(() => {
    listAnalyses()
      .then((items) => setPastAnalyses(items || []))
      .catch(() => { });
  }, []);

  const hasCvSource = Boolean(selectedAnalysisId || file);

  const handleStart = async (e) => {
    e.preventDefault();
    if (!hasCvSource || !position.trim() || !hasEnoughTokens || submitting) return;

    setError('');
    setSubmitting(true);

    try {
      const data = await startInterview({
        file: selectedAnalysisId ? null : file,
        analysisId: selectedAnalysisId || undefined,
        jobDescription,
        position: position.trim(),
        mode,
        count: effectiveCount,
      });

      if (typeof data.tokensRemaining === 'number') {
        updateTokens(data.tokensRemaining);
      }

      navigate(`/interview/${data.sessionId}/q/1`);
    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
        'Could not start interview session. Any deducted tokens have been refunded.'
      );
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-12">
        <div className="mb-6 sm:mb-8">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mb-2">
            Mock Interview Setup
          </h1>
          <p className="text-sm sm:text-base text-slate-500">
            Configure your adaptive AI interview tailored to your CV, target role, and past performance memory.
          </p>
        </div>

        <form onSubmit={handleStart} className="space-y-6">
          {/* CV Selection */}
          <div className="card p-6 space-y-4">
            <h2 className="text-sm font-semibold text-slate-800">1. Resume / CV Source</h2>

            {prefilledAnalysisId ? (
              <div className="flex items-center justify-between p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="flex items-center gap-3">
                  <CheckCircle2 size={20} className="text-emerald-600" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Reusing parsed CV from your ATS Analysis
                    </p>
                    <p className="text-xs text-slate-500">No need to re-upload your PDF.</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedAnalysisId('')}
                  className="text-xs font-medium text-slate-600 hover:text-slate-900 underline"
                >
                  Use another CV
                </button>
              </div>
            ) : (
              <>
                {pastAnalyses.length > 0 && (
                  <div>
                    <label
                      htmlFor="past-cv"
                      className="block text-xs font-medium text-slate-600 mb-1.5"
                    >
                      Pick a previously analyzed CV (optional)
                    </label>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <select
                        id="past-cv"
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
                                err.response?.data?.error?.message ||
                                'Failed to delete saved CV.'
                              );
                            } finally {
                              setDeletingCv(false);
                            }
                          }}
                          title="Delete selected saved CV"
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
              </>
            )}
          </div>

          {/* Role, Mode, Count, JD */}
          <div className="card p-6 space-y-5">
            <h2 className="text-sm font-semibold text-slate-800">2. Interview Configuration</h2>

            <div>
              <label htmlFor="position-input" className="block text-xs font-medium text-slate-600 mb-1.5">
                Position / Job Title
              </label>
              <div className="relative">
                <Briefcase size={16} className="absolute left-3.5 top-3 text-slate-400" />
                <input
                  id="position-input"
                  type="text"
                  required
                  maxLength={120}
                  value={position}
                  onChange={(e) => setPosition(e.target.value)}
                  placeholder="e.g. Full Stack Developer"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-2.5 text-sm text-slate-800 focus:bg-white focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {COMMON_ROLES.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setPosition(r)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${position === r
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
                    className={`px-3 py-2.5 rounded-xl border text-sm font-semibold transition-all cursor-pointer ${mode === m.value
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
              <div className="flex items-center justify-between mb-2">
                <label htmlFor="q-count" className="text-xs font-medium text-slate-600">
                  Number of Questions (3–{maxAffordableQuestions})
                </label>
                <span className="text-sm font-bold text-slate-900">
                  {effectiveCount} questions ({totalCost} tokens)
                </span>
              </div>
              <input
                id="q-count"
                type="range"
                min={3}
                max={maxAffordableQuestions}
                value={effectiveCount}
                onChange={(e) => setCount(Number(e.target.value))}
                className="w-full accent-emerald-600 cursor-pointer"
              />
              <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                <span>3 ({3 * costPerQuestion} tokens)</span>
                <span>Max affordable: {maxAffordableQuestions} ({maxAffordableQuestions * costPerQuestion} tokens)</span>
              </div>
            </div>

            <div>
              <label htmlFor="interview-jd" className="block text-xs font-medium text-slate-600 mb-1.5">
                Job Description <span className="text-slate-400">(Optional)</span>
              </label>
              <textarea
                id="interview-jd"
                rows={4}
                maxLength={6000}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste a target job description to tailor questions even further..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          {!hasEnoughTokens && (
            <div className="flex items-center gap-2.5 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
              <AlertCircle size={18} className="flex-shrink-0" />
              <span>
                Insufficient tokens: this session requires <strong>{totalCost}</strong> tokens, and you have <strong>{tokens}</strong>. Reduce the question count to continue.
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
                Total Cost: <strong className="text-slate-900">{totalCost} tokens</strong> ({effectiveCount} × {costPerQuestion})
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
                  Generating Questions...
                </>
              ) : (
                <>
                  <Play size={16} />
                  Start Interview Session
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
};
