import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  History as HistoryIcon,
  FileText,
  MessageSquare,
  ArrowRight,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { Loader } from '../components/Loader';
import { fetchHistory } from '../services/historyService';
import { deleteMyAccountData } from '../services/authService';

export const History = () => {
  const navigate = useNavigate();
  const [tab, setTab] = useState('interviews');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);

  const loadHistory = (targetPage = page) => {
    setLoading(true);
    setError('');
    fetchHistory({ page: targetPage, limit: 10, type: 'all' })
      .then((res) => setData(res))
      .catch((err) => setError(err.response?.data?.error?.message || 'Failed to load history.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadHistory(page);
  }, [page]);

  const handleDeleteAll = async () => {
    const confirmed = window.confirm(
      'Delete all your stored ATS analyses, mock interviews, and AI memory? This cannot be undone.'
    );
    if (!confirmed) return;

    setDeleting(true);
    try {
      await deleteMyAccountData();
      setPage(1);
      loadHistory(1);
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to delete data.');
    } finally {
      setDeleting(false);
    }
  };

  const interviews = data?.interviews || { items: [], totalPages: 1 };
  const analyses = data?.analyses || { items: [], totalPages: 1 };

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-5 sm:space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 flex items-center gap-2.5">
              <HistoryIcon size={24} className="text-emerald-600 flex-shrink-0" />
              Your History
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Review past interview reports, resume in-progress sessions, or revisit ATS analyses.
            </p>
          </div>

          <button
            type="button"
            onClick={handleDeleteAll}
            disabled={deleting}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
          >
            <Trash2 size={14} />
            {deleting ? 'Deleting...' : 'Delete My Data'}
          </button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap sm:inline-flex rounded-xl bg-slate-200/70 p-1 gap-1">
          <button
            type="button"
            onClick={() => setTab('interviews')}
            className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${tab === 'interviews' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
          >
            <MessageSquare size={14} />
            Interviews ({interviews.total ?? interviews.items.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('analyses')}
            className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${tab === 'analyses' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
          >
            <FileText size={14} />
            ATS Analyses ({analyses.total ?? analyses.items.length})
          </button>
        </div>

        {error && (
          <div className="flex items-center gap-2 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <Loader message="Loading your history..." />
        ) : tab === 'interviews' ? (
          interviews.items.length === 0 ? (
            <div className="card p-12 text-center space-y-3">
              <p className="text-slate-600 font-medium">No mock interviews yet.</p>
              <button type="button" onClick={() => navigate('/interview')} className="btn-primary">
                Start Your First Interview
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {interviews.items.map((item) => {
                const isDone = item.status === 'completed';
                return (
                  <div
                    key={item.id}
                    className="card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:shadow-md transition-shadow"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                        <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                        <span>•</span>
                        <span className="uppercase font-semibold">{item.mode}</span>
                        <span>•</span>
                        <span>{item.totalQuestions} questions</span>
                      </div>
                      <h3 className="font-semibold text-slate-900 text-base">{item.position}</h3>
                    </div>

                    <div className="flex items-center gap-3">
                      {isDone ? (
                        <>
                          <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold">
                            Score: {item.overallScore ?? 0}/100
                          </span>
                          <button
                            type="button"
                            onClick={() => navigate(`/interview-report/${item.id}`)}
                            className="btn-outline text-xs px-4 py-2"
                          >
                            View Report <ArrowRight size={13} />
                          </button>
                        </>
                      ) : (
                        <>
                          <span className="px-3 py-1 rounded-full bg-amber-50 text-amber-700 text-xs font-bold">
                            In Progress
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              navigate(
                                item.sessionType === 'mock'
                                  ? `/mock-interview/${item.id}`
                                  : `/interview/${item.id}/q/${item.nextQuestionNo || 1}`
                              )
                            }
                            className="btn-primary text-xs px-4 py-2"
                          >
                            Resume <ArrowRight size={13} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : analyses.items.length === 0 ? (
          <div className="card p-12 text-center space-y-3">
            <p className="text-slate-600 font-medium">No ATS resume analyses yet.</p>
            <button type="button" onClick={() => navigate('/analyze')} className="btn-primary">
              Analyze a Resume
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {analyses.items.map((item) => (
              <div
                key={item.id}
                className="card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:shadow-md transition-shadow"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                    <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                    {item.detectedRole && (
                      <>
                        <span>•</span>
                        <span>{item.detectedRole}</span>
                      </>
                    )}
                  </div>
                  <h3 className="font-semibold text-slate-900 text-base">{item.fileName}</h3>
                </div>

                <div className="flex items-center gap-3">
                  <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold">
                    ATS: {item.atsScore}/100
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate(`/analyze/result/${item.id}`)}
                    className="btn-outline text-xs px-4 py-2"
                  >
                    View Analysis <ArrowRight size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {(tab === 'interviews' ? interviews.totalPages : analyses.totalPages) > 1 && (
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="btn-secondary text-xs px-4 py-2 disabled:opacity-40"
            >
              Previous
            </button>
            <span className="text-xs text-slate-500 font-medium">Page {page}</span>
            <button
              type="button"
              disabled={page >= (tab === 'interviews' ? interviews.totalPages : analyses.totalPages)}
              onClick={() => setPage((p) => p + 1)}
              className="btn-secondary text-xs px-4 py-2 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};
