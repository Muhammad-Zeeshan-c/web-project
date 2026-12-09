import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  AlertCircle,
  Lightbulb,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  RotateCcw,
  Mic,
  Keyboard,
} from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { ScoreRing } from '../components/ScoreRing';
import { Loader } from '../components/Loader';
import { getInterviewSession } from '../services/interviewService';

export const InterviewReport = () => {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedNo, setExpandedNo] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getInterviewSession(sessionId)
      .then((data) => {
        if (active) setSession(data);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.error?.message || 'Report not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [sessionId]);

  if (loading) {
    return (
      <DashboardLayout>
        <Loader message="Loading interview report..." />
      </DashboardLayout>
    );
  }

  if (error || !session) {
    return (
      <DashboardLayout>
        <div className="max-w-xl mx-auto px-4 py-20 text-center">
          <AlertCircle size={36} className="text-red-500 mx-auto mb-3" />
          <h1 className="font-display text-xl font-bold text-slate-900 mb-2">Report Unavailable</h1>
          <p className="text-sm text-slate-500 mb-6">{error}</p>
          <Link to="/history" className="btn-primary">
            Back to History
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  if (session.status !== 'completed') {
    const nextQ = session.questions?.find((q) => !q.answeredAt && !q.skipped)?.no || 1;
    return (
      <DashboardLayout>
        <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
          <h1 className="font-display text-2xl font-bold text-slate-900">Interview In Progress</h1>
          <p className="text-sm text-slate-500">
            This session for <strong>{session.position}</strong> has not been completed yet.
          </p>
          <button
            type="button"
            onClick={() => navigate(`/interview/${session.id}/q/${nextQ}`)}
            className="btn-primary"
          >
            Resume at Question {nextQ} <ArrowRight size={16} />
          </button>
        </div>
      </DashboardLayout>
    );
  }

  const { overall, questions } = session;
  const answeredCount = questions.filter((q) => !q.skipped).length;
  const skippedCount = questions.length - answeredCount;

  const radarData = [
    { dimension: 'Clarity', score: overall?.dimensionAverages?.clarity ?? 0 },
    { dimension: 'Correctness', score: overall?.dimensionAverages?.correctness ?? 0 },
    { dimension: 'Completeness', score: overall?.dimensionAverages?.completeness ?? 0 },
    { dimension: 'Relevance', score: overall?.dimensionAverages?.relevance ?? 0 },
    { dimension: 'Communication', score: overall?.dimensionAverages?.communication ?? 0 },
  ];

  const questionBarData = questions.map((q) => ({
    name: `Q${q.no}`,
    score: q.score ?? 0,
  }));

  const categoryData = (overall?.categoryAverages || []).map((c) => ({
    category: c.category,
    score: c.averageScore,
  }));

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-5 sm:space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600 mb-1">
              {session.mode} Interview • {new Date(session.completedAt || session.createdAt).toLocaleDateString()}
            </p>
            <h1 className="font-display text-xl sm:text-2xl lg:text-3xl font-bold text-slate-900 break-words">
              {session.position} — Report
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button type="button" onClick={() => navigate('/history')} className="btn-outline text-xs px-4 py-2.5">
              History
            </button>
            <button type="button" onClick={() => navigate('/interview')} className="btn-primary text-xs px-4 py-2.5">
              <RotateCcw size={14} /> New Interview
            </button>
          </div>
        </div>

        {/* Overview + Summary */}
        <div className="card p-6 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div className="flex flex-col items-center">
            <ScoreRing score={overall?.score ?? 0} size={156} label="Overall Score" />
            <p className="text-xs text-slate-500 mt-2">
              {answeredCount} answered • {skippedCount} skipped • {session.totalQuestions} total
            </p>
          </div>
          <div className="md:col-span-2 space-y-4">
            <p className="text-sm text-slate-700 leading-relaxed">{overall?.summary}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                <p className="text-xs font-bold text-emerald-800 uppercase mb-1.5">Strengths</p>
                <ul className="space-y-1 text-xs text-emerald-900">
                  {overall?.strengths?.map((s, i) => (
                    <li key={i}>• {s}</li>
                  ))}
                </ul>
              </div>
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
                <p className="text-xs font-bold text-amber-800 uppercase mb-1.5">Next Steps</p>
                <ul className="space-y-1 text-xs text-amber-900">
                  {overall?.nextSteps?.map((s, i) => (
                    <li key={i}>• {s}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Analytics Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card p-4 sm:p-6 min-w-0">
            <h2 className="font-semibold text-slate-900 text-sm sm:text-base mb-4">Dimension Breakdown (0–10)</h2>
            <div className="h-60 sm:h-64 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="dimension" tick={{ fontSize: 10 }} />
                  <PolarRadiusAxis domain={[0, 10]} tick={{ fontSize: 10 }} />
                  <Radar
                    name="Score"
                    dataKey="score"
                    stroke="#059669"
                    fill="#10b981"
                    fillOpacity={0.35}
                  />
                  <Tooltip />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card p-4 sm:p-6 min-w-0">
            <h2 className="font-semibold text-slate-900 text-sm sm:text-base mb-4">Score per Question (0–10)</h2>
            <div className="h-60 sm:h-64 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={questionBarData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 10]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="score" fill="#0f172a" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {categoryData.length > 0 && (
          <div className="card p-4 sm:p-6 min-w-0">
            <h2 className="font-semibold text-slate-900 text-sm sm:text-base mb-4">Average Score by Category (%)</h2>
            <div className="h-56 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="category" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="score" fill="#10b981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Per-Question Breakdown */}
        <div className="card p-6 space-y-3">
          <h2 className="font-semibold text-slate-900 mb-2">Question-by-Question Review</h2>
          {questions.map((q) => {
            const isOpen = expandedNo === q.no;
            return (
              <div key={q.no} className="rounded-xl border border-slate-200 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setExpandedNo(isOpen ? null : q.no)}
                  className="w-full flex items-center justify-between gap-4 p-4 bg-slate-50 hover:bg-slate-100 text-left transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
                      <span className="font-bold text-slate-700">Q{q.no}</span>
                      <span>•</span>
                      <span>{q.category}</span>
                      <span>•</span>
                      <span className="capitalize">{q.difficulty}</span>
                      {q.answerMode && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-slate-200 text-[11px]">
                          {q.answerMode === 'voice' ? <Mic size={11} /> : <Keyboard size={11} />}
                          {q.answerMode}
                        </span>
                      )}
                      {q.skipped && (
                        <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-700 text-[11px] font-semibold">
                          Skipped
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-slate-900">{q.text}</p>
                  </div>

                  <div className="flex items-center gap-3 flex-shrink-0">
                    <span className="text-base font-bold text-slate-900">{q.score ?? 0}/10</span>
                    {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                  </div>
                </button>

                {isOpen && (
                  <div className="p-4 bg-white space-y-3 border-t border-slate-200 text-sm">
                    {!q.skipped && q.answerText && (
                      <div>
                        <p className="text-xs font-semibold text-slate-500 uppercase mb-1">Your Answer</p>
                        <p className="text-slate-700 whitespace-pre-wrap bg-slate-50 p-3 rounded-lg">
                          {q.answerText}
                        </p>
                      </div>
                    )}
                    {q.feedback && (
                      <div>
                        <p className="text-xs font-semibold text-slate-500 uppercase mb-1">AI Review</p>
                        <p className="text-slate-700">{q.feedback}</p>
                      </div>
                    )}
                    {q.idealAnswer && (
                      <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                        <p className="text-xs font-semibold text-emerald-800 flex items-center gap-1 mb-1">
                          <Lightbulb size={13} /> Ideal Answer
                        </p>
                        <p className="text-emerald-950 text-xs leading-relaxed">{q.idealAnswer}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </DashboardLayout>
  );
};
