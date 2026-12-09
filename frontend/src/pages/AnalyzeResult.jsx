import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Download,
  RotateCcw,
  ArrowRight,
  CheckCircle,
  AlertTriangle,
  ShieldAlert,
  Sparkles,
  FileText,
  AlertCircle,
  Mail,
} from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { ScoreRing } from '../components/ScoreRing';
import { Loader } from '../components/Loader';
import { CoverLetterModal } from '../components/CoverLetterModal';
import { getAnalysisById } from '../services/analyzeService';
import { exportAtsReportPdf } from '../utils/exportPdf';

const priorityBadge = (priority) => {
  if (priority === 'high') return 'bg-red-50 text-red-700 border-red-200';
  if (priority === 'medium') return 'bg-amber-50 text-amber-700 border-amber-200';
  return 'bg-slate-50 text-slate-600 border-slate-200';
};

const severityBadge = (severity) => {
  if (severity === 'error') return 'bg-red-100 text-red-700';
  if (severity === 'warning') return 'bg-amber-100 text-amber-700';
  return 'bg-blue-100 text-blue-700';
};

export const AnalyzeResult = () => {
  const { analysisId } = useParams();
  const navigate = useNavigate();
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCoverLetter, setShowCoverLetter] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getAnalysisById(analysisId)
      .then((data) => {
        if (active) setAnalysis(data);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.error?.message || 'Analysis not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [analysisId]);

  if (loading) {
    return (
      <DashboardLayout>
        <Loader message="Loading your ATS report..." />
      </DashboardLayout>
    );
  }

  if (error || !analysis) {
    return (
      <DashboardLayout>
        <div className="max-w-xl mx-auto px-4 py-20 text-center">
          <AlertCircle size={36} className="text-red-500 mx-auto mb-3" />
          <h1 className="font-display text-xl font-bold text-slate-900 mb-2">Unable to load analysis</h1>
          <p className="text-sm text-slate-500 mb-6">{error}</p>
          <Link to="/analyze" className="btn-primary">
            Back to Analyzer
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  const { result } = analysis;

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-5 sm:space-y-6">
        {/* Top Header + Required Actions */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-500 mb-1">
              <FileText size={13} className="flex-shrink-0" />
              <span className="truncate max-w-[200px] sm:max-w-xs">{analysis.fileName}</span>
              <span>•</span>
              <span>{new Date(analysis.createdAt).toLocaleDateString()}</span>
            </div>
            <h1 className="font-display text-xl sm:text-2xl lg:text-3xl font-bold text-slate-900">
              ATS Analysis Report
            </h1>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => exportAtsReportPdf(analysis)}
              className="btn-outline text-xs px-3 sm:px-4 py-2.5"
            >
              <Download size={14} />
              Export Report
            </button>
            <button
              type="button"
              onClick={() => navigate('/analyze')}
              className="btn-secondary text-xs px-3 sm:px-4 py-2.5"
            >
              <RotateCcw size={14} />
              New Analysis
            </button>
            <button
              type="button"
              onClick={() => setShowCoverLetter(true)}
              className="btn-outline text-xs px-3 sm:px-4 py-2.5 col-span-2 sm:col-span-1"
            >
              <Mail size={14} />
              Generate Cover Letter
            </button>
            <button
              type="button"
              onClick={() =>
                navigate(
                  `/interview?analysisId=${encodeURIComponent(analysis.id)}&role=${encodeURIComponent(
                    result.detectedRole || ''
                  )}`
                )
              }
              className="btn-primary text-xs px-3 sm:px-4 py-2.5 col-span-2 sm:col-span-1"
            >
              Prepare for Interview
              <ArrowRight size={14} />
            </button>
          </div>
        </div>

        {/* Overview Card */}
        <div className="card p-6 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div className="flex justify-center">
            <ScoreRing score={result.atsScore} size={156} label="Overall ATS Score" />
          </div>
          <div className="md:col-span-2 space-y-4">
            {result.detectedRole && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
                <Sparkles size={12} /> Detected Role: {result.detectedRole}
              </div>
            )}
            <p className="text-sm text-slate-700 leading-relaxed">{result.summary}</p>
            {result.detectedSkills?.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  Detected Skills
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {result.detectedSkills.map((skill) => (
                    <span
                      key={skill}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Strong Points & Missing Keywords */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card p-6">
            <h2 className="font-semibold text-slate-900 flex items-center gap-2 mb-4">
              <CheckCircle size={18} className="text-emerald-600" />
              Strong Points
            </h2>
            <ul className="space-y-2.5">
              {result.strongPoints?.map((point, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-2 flex-shrink-0" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="card p-6">
            <h2 className="font-semibold text-slate-900 flex items-center gap-2 mb-4">
              <AlertTriangle size={18} className="text-amber-500" />
              Missing Keywords
            </h2>
            {result.missingKeywords?.length ? (
              <div className="flex flex-wrap gap-2">
                {result.missingKeywords.map((item, idx) => (
                  <div
                    key={idx}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-medium ${priorityBadge(
                      item.priority
                    )}`}
                  >
                    <span className="font-semibold">{item.keyword}</span>
                    {item.context && <span className="opacity-75"> • {item.context}</span>}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">No major missing keywords detected.</p>
            )}
          </div>
        </div>

        {/* Formatting & Compliance Issues */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card p-6">
            <h2 className="font-semibold text-slate-900 mb-4">Formatting Issues</h2>
            {result.formattingIssues?.length ? (
              <div className="space-y-3">
                {result.formattingIssues.map((issue, idx) => (
                  <div key={idx} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-semibold text-sm text-slate-900">{issue.title}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase ${severityBadge(
                          issue.severity
                        )}`}
                      >
                        {issue.severity}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{issue.description}</p>
                    {issue.section && (
                      <p className="text-[11px] text-slate-400 mt-1">Section: {issue.section}</p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">No formatting issues found.</p>
            )}
          </div>

          <div className="card p-6">
            <h2 className="font-semibold text-slate-900 flex items-center gap-2 mb-4">
              <ShieldAlert size={18} className="text-slate-700" />
              ATS Compliance Checks
            </h2>
            {result.complianceIssues?.length ? (
              <div className="space-y-3">
                {result.complianceIssues.map((issue, idx) => (
                  <div key={idx} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-semibold text-sm text-slate-900">{issue.title}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase ${severityBadge(
                          issue.severity
                        )}`}
                      >
                        {issue.severity}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{issue.description}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">Your resume passes ATS parseability checks.</p>
            )}
          </div>
        </div>

        {/* Prioritized Improvements */}
        <div className="card p-6">
          <h2 className="font-semibold text-slate-900 mb-4">Prioritized Improvements</h2>
          <div className="space-y-3">
            {result.improvements?.map((imp, idx) => (
              <div
                key={idx}
                className="flex items-start gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200"
              >
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase border flex-shrink-0 mt-0.5 ${priorityBadge(
                    imp.priority
                  )}`}
                >
                  {imp.priority}
                </span>
                <div>
                  <p className="text-sm font-semibold text-slate-900">{imp.title}</p>
                  <p className="text-sm text-slate-600 mt-0.5">{imp.action}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      {showCoverLetter && (
        <CoverLetterModal
          analysis={analysis}
          onClose={() => setShowCoverLetter(false)}
        />
      )}
    </DashboardLayout>
  );
};
