import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, AlertCircle, Shield, Coins } from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { FileDropzone } from '../components/FileDropzone';
import { useAuth } from '../hooks/useAuth';
import { uploadAndAnalyze } from '../services/analyzeService';

const stages = [
  'Uploading PDF securely...',
  'Extracting text from resume...',
  'Checking ATS parseability & keywords...',
  'Generating prioritized improvements...',
];

export const Analyze = () => {
  const { tokens, costs, updateTokens } = useAuth();
  const navigate = useNavigate();

  const [file, setFile] = useState(null);
  const [jobDescription, setJobDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);
  const [error, setError] = useState('');

  const cost = costs.ANALYSIS_COST ?? 50;
  const hasEnoughTokens = tokens >= cost;

  useEffect(() => {
    if (!submitting) return undefined;
    const interval = setInterval(() => {
      setStageIndex((prev) => (prev < stages.length - 1 ? prev + 1 : prev));
    }, 2200);
    return () => clearInterval(interval);
  }, [submitting]);

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!file || submitting || !hasEnoughTokens) return;

    setError('');
    setSubmitting(true);
    setStageIndex(0);

    try {
      const data = await uploadAndAnalyze(file, jobDescription);
      if (typeof data.tokensRemaining === 'number') {
        updateTokens(data.tokensRemaining);
      }
      navigate(`/analyze/result/${data.analysis.id}`);
    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
          'Failed to analyze resume. If tokens were deducted, they have been refunded.'
      );
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-12">
        <div className="mb-6 sm:mb-8">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mb-2">
            ATS Resume Analyzer
          </h1>
          <p className="text-sm sm:text-base text-slate-500">
            Upload your PDF resume to get an AI-powered ATS score, missing keyword gaps, and formatting fixes.
          </p>
        </div>

        {submitting ? (
          <div className="card p-10 text-center animate-fade-in">
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 flex items-center justify-center mx-auto mb-5">
              <div className="w-8 h-8 rounded-full border-4 border-emerald-500 border-t-transparent animate-spin" />
            </div>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">Analyzing Your Resume</h2>
            <p className="text-sm text-emerald-600 font-medium">{stages[stageIndex]}</p>
            <p className="text-xs text-slate-400 mt-4">This usually takes 10–25 seconds.</p>
          </div>
        ) : (
          <form onSubmit={handleAnalyze} className="space-y-6">
            <div className="card p-6 space-y-5">
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-2">
                  1. Upload Resume (PDF)
                </label>
                <FileDropzone
                  selectedFile={file}
                  onFileSelected={(f) => {
                    setFile(f);
                    setError('');
                  }}
                  onClear={() => setFile(null)}
                />
              </div>

              <div>
                <label
                  htmlFor="jd-input"
                  className="block text-sm font-semibold text-slate-800 mb-1"
                >
                  2. Target Job Description{' '}
                  <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <p className="text-xs text-slate-500 mb-2">
                  Paste a job description to compare missing keywords directly against the role.
                </p>
                <textarea
                  id="jd-input"
                  rows={5}
                  maxLength={6000}
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Paste the job description here (responsibilities, required skills, qualifications)..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-emerald-500 focus:outline-none transition-colors"
                />
              </div>

              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                <Shield size={15} className="text-emerald-600 flex-shrink-0 mt-0.5" />
                <span>
                  <strong>Privacy Notice:</strong> Only the extracted text from your PDF is sent to our third-party AI provider (OpenRouter) for analysis. Raw PDF files are never stored on disk.
                </span>
              </div>
            </div>

            {!hasEnoughTokens && (
              <div className="flex items-center gap-2.5 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
                <AlertCircle size={18} className="flex-shrink-0" />
                <span>
                  Insufficient tokens: ATS analysis costs <strong>{cost}</strong> tokens, and you currently have <strong>{tokens}</strong>.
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
                  Cost: <strong className="text-slate-900">{cost} tokens</strong> (Balance: {tokens})
                </span>
              </div>

              <button
                type="submit"
                disabled={!file || !hasEnoughTokens || submitting}
                className="btn-primary px-7 py-3 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Sparkles size={16} />
                Run ATS Analysis
              </button>
            </div>
          </form>
        )}
      </div>
    </DashboardLayout>
  );
};
