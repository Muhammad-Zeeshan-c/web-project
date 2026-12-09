import { useState, useEffect, useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Legend,
} from 'recharts';
import {
  Plus,
  Search,
  LayoutGrid,
  Table as TableIcon,
  Pencil,
  Trash2,
  X,
  Briefcase,
  AlertCircle,
} from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { Loader } from '../components/Loader';
import { fetchJobs, createJob, updateJob, deleteJob } from '../services/jobService';

const STATUS_META = {
  applied: {
    label: 'Applied',
    badge: 'bg-blue-50 text-blue-700 border-blue-200',
    color: '#2563eb',
  },
  interviewed: {
    label: 'Interviewed',
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
    color: '#f59e0b',
  },
  offer_received: {
    label: 'Offer Received',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    color: '#10b981',
  },
  accepted: {
    label: 'Accepted',
    badge: 'bg-green-100 text-green-800 border-green-300',
    color: '#16a34a',
  },
  rejected: {
    label: 'Rejected',
    badge: 'bg-red-50 text-red-700 border-red-200',
    color: '#dc2626',
  },
  not_interested: {
    label: 'Not Interested',
    badge: 'bg-slate-100 text-slate-600 border-slate-200',
    color: '#64748b',
  },
};

const WORK_MODE_OPTIONS = [
  { value: 'remote', label: 'Remote', color: '#059669' },
  { value: 'hybrid', label: 'Hybrid', color: '#2563eb' },
  { value: 'onsite', label: 'Onsite', color: '#0f172a' },
];

const EMPTY_FORM = {
  company: '',
  position: '',
  location: '',
  workMode: 'remote',
  status: 'applied',
  dateApplied: new Date().toISOString().slice(0, 10),
  salary: '',
  note: '',
};

export const JobTracker = () => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [view, setView] = useState('table'); // 'table' | 'kanban'
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState('');

  const loadJobs = () => {
    setLoading(true);
    setError('');
    fetchJobs()
      .then((res) => setJobs(res.jobs || []))
      .catch((err) => setError(err.response?.data?.error?.message || 'Failed to load job applications.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadJobs();
  }, []);

  const analytics = useMemo(() => {
    const byStatus = Object.fromEntries(Object.keys(STATUS_META).map((k) => [k, 0]));
    const byMode = { remote: 0, hybrid: 0, onsite: 0 };

    for (const j of jobs) {
      if (byStatus[j.status] !== undefined) byStatus[j.status] += 1;
      if (byMode[j.workMode] !== undefined) byMode[j.workMode] += 1;
    }

    const statusChart = Object.entries(STATUS_META).map(([key, meta]) => ({
      name: meta.label,
      count: byStatus[key] || 0,
      fill: meta.color,
    }));

    const modeChart = WORK_MODE_OPTIONS.map((m) => ({
      name: m.label,
      value: byMode[m.value] || 0,
      fill: m.color,
    })).filter((m) => m.value > 0);

    return {
      total: jobs.length,
      byStatus,
      offersTotal: (byStatus.offer_received || 0) + (byStatus.accepted || 0),
      statusChart,
      modeChart,
    };
  }, [jobs]);

  const filteredJobs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return jobs.filter((j) => {
      if (statusFilter !== 'all' && j.status !== statusFilter) return false;
      if (!q) return true;
      return (
        j.company.toLowerCase().includes(q) ||
        j.position.toLowerCase().includes(q) ||
        (j.location || '').toLowerCase().includes(q)
      );
    });
  }, [jobs, search, statusFilter]);

  const openAddModal = () => {
    setEditingJob(null);
    setModalError('');
    setForm({ ...EMPTY_FORM, dateApplied: new Date().toISOString().slice(0, 10) });
    setModalOpen(true);
  };

  const openEditModal = (job) => {
    setEditingJob(job);
    setModalError('');
    setForm({
      company: job.company,
      position: job.position,
      location: job.location || '',
      workMode: job.workMode || 'onsite',
      status: job.status || 'applied',
      dateApplied: job.dateApplied ? new Date(job.dateApplied).toISOString().slice(0, 10) : '',
      salary: job.salary || '',
      note: job.note || '',
    });
    setModalOpen(true);
  };

  const handleSaveJob = async (e) => {
    e.preventDefault();
    if (!form.company.trim() || !form.position.trim() || saving) return;

    setSaving(true);
    setModalError('');
    setError('');
    try {
      const payload = {
        company: form.company.trim(),
        position: form.position.trim(),
        location: form.location.trim(),
        workMode: form.workMode,
        status: form.status,
        salary: form.salary.trim(),
        note: form.note.trim(),
        ...(form.dateApplied ? { dateApplied: form.dateApplied } : {}),
      };

      if (editingJob) {
        const updated = await updateJob(editingJob.id, payload);
        setJobs((prev) => prev.map((j) => (j.id === updated.id ? updated : j)));
      } else {
        const created = await createJob(payload);
        setJobs((prev) => [created, ...prev]);
      }
      setModalOpen(false);
    } catch (err) {
      setModalError(err.response?.data?.error?.message || 'Failed to save job. Please ensure the backend server is running.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickPatch = async (jobId, patch) => {
    try {
      const updated = await updateJob(jobId, patch);
      setJobs((prev) => prev.map((j) => (j.id === updated.id ? updated : j)));
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Could not update job.');
    }
  };

  const handleDelete = async (jobId) => {
    if (!window.confirm('Remove this job application?')) return;
    try {
      await deleteJob(jobId);
      setJobs((prev) => prev.filter((j) => j.id !== jobId));
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Could not delete job.');
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 flex items-center gap-2.5">
              <Briefcase size={24} className="text-emerald-600 flex-shrink-0" />
              Job Application Tracker
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Track every application from Applied to Offer, monitor interview progress, and analyze your pipeline.
            </p>
          </div>
          <button
            type="button"
            onClick={openAddModal}
            className="btn-primary text-xs sm:text-sm px-4 py-2.5 self-start sm:self-auto"
          >
            <Plus size={16} /> Add Job Application
          </button>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          {[
            { label: 'Total Jobs', value: analytics.total, cls: 'text-slate-900' },
            { label: 'Applied', value: analytics.byStatus.applied, cls: 'text-blue-600' },
            { label: 'Interviewed', value: analytics.byStatus.interviewed, cls: 'text-amber-600' },
            { label: 'Offers / Accepted', value: analytics.offersTotal, cls: 'text-emerald-600' },
            { label: 'Rejected', value: analytics.byStatus.rejected, cls: 'text-red-600' },
          ].map((kpi) => (
            <div key={kpi.label} className="card p-4">
              <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
              <p className={`font-display text-2xl sm:text-3xl font-bold mt-1 ${kpi.cls}`}>
                {kpi.value}
              </p>
            </div>
          ))}
        </div>

        {/* Analytics Charts */}
        {jobs.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="card p-4 sm:p-6 lg:col-span-2 min-w-0">
              <h2 className="font-semibold text-slate-900 text-sm sm:text-base mb-4">
                Applications by Status
              </h2>
              <div className="h-56 sm:h-64 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.statusChart}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                      {analytics.statusChart.map((entry) => (
                        <Cell key={entry.name} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card p-4 sm:p-6 min-w-0">
              <h2 className="font-semibold text-slate-900 text-sm sm:text-base mb-4">
                Work Mode Split
              </h2>
              <div className="h-56 sm:h-64 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics.modeChart}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={75}
                      paddingAngle={3}
                    >
                      {analytics.modeChart.map((entry) => (
                        <Cell key={entry.name} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {/* Controls Bar */}
        <div className="card p-3 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
            <div className="relative flex-1 min-w-0">
              <Search size={15} className="absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search company, position, or location..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs sm:text-sm focus:bg-white focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs sm:text-sm text-slate-700 focus:bg-white focus:border-emerald-500 focus:outline-none"
            >
              <option value="all">All Statuses</option>
              {Object.entries(STATUS_META).map(([key, meta]) => (
                <option key={key} value={key}>
                  {meta.label}
                </option>
              ))}
            </select>
          </div>

          <div className="inline-flex rounded-xl bg-slate-100 p-1 self-start md:self-auto">
            <button
              type="button"
              onClick={() => setView('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                view === 'table' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              <TableIcon size={14} /> Table
            </button>
            <button
              type="button"
              onClick={() => setView('kanban')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                view === 'kanban' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              <LayoutGrid size={14} /> Kanban
            </button>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <Loader message="Loading your job tracker..." />
        ) : filteredJobs.length === 0 ? (
          <div className="card p-10 text-center space-y-3">
            <p className="text-slate-600 font-medium">
              {jobs.length === 0 ? 'No job applications tracked yet.' : 'No matching jobs found.'}
            </p>
            <button type="button" onClick={openAddModal} className="btn-primary text-xs">
              <Plus size={14} /> Add Your First Job
            </button>
          </div>
        ) : view === 'table' ? (
          /* Horizontally scrollable wrapper so narrow mobile screens keep crisp table rows */
          <div className="card overflow-hidden">
            <div className="overflow-x-auto w-full">
              <table className="w-full min-w-[920px] text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-3">#</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3">Company</th>
                    <th className="py-3 px-3">Position</th>
                    <th className="py-3 px-3">Location</th>
                    <th className="py-3 px-3">Mode</th>
                    <th className="py-3 px-3">Date Applied</th>
                    <th className="py-3 px-3">Salary</th>
                    <th className="py-3 px-3">Note</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredJobs.map((job, idx) => {
                    const meta = STATUS_META[job.status] || STATUS_META.applied;
                    return (
                      <tr key={job.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-3 font-semibold text-slate-400">{idx + 1}</td>
                        <td className="py-3 px-3">
                          <select
                            value={job.status}
                            aria-label={`Status for ${job.company}`}
                            onChange={(e) => handleQuickPatch(job.id, { status: e.target.value })}
                            className={`rounded-full border px-2.5 py-1 text-xs font-semibold cursor-pointer focus:outline-none ${meta.badge}`}
                          >
                            {Object.entries(STATUS_META).map(([key, m]) => (
                              <option key={key} value={key} className="bg-white text-slate-800">
                                {m.label}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 px-3 font-semibold text-slate-900">{job.company}</td>
                        <td className="py-3 px-3 text-slate-800">{job.position}</td>
                        <td className="py-3 px-3 text-slate-600">{job.location || '—'}</td>
                        <td className="py-3 px-3">
                          <select
                            value={job.workMode}
                            aria-label={`Work mode for ${job.company}`}
                            onChange={(e) => handleQuickPatch(job.id, { workMode: e.target.value })}
                            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 font-medium cursor-pointer focus:outline-none"
                          >
                            {WORK_MODE_OPTIONS.map((m) => (
                              <option key={m.value} value={m.value}>
                                {m.label}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                          {job.dateApplied ? new Date(job.dateApplied).toLocaleDateString() : '—'}
                        </td>
                        <td className="py-3 px-3">
                          <input
                            type="text"
                            defaultValue={job.salary || ''}
                            placeholder="Add salary"
                            aria-label={`Salary for ${job.company}`}
                            onBlur={(e) => {
                              const val = e.target.value.trim();
                              if (val !== (job.salary || '')) {
                                handleQuickPatch(job.id, { salary: val });
                              }
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') e.currentTarget.blur();
                            }}
                            className="w-28 rounded-lg border border-transparent hover:border-slate-200 focus:border-emerald-500 focus:bg-white bg-transparent px-2 py-1 text-xs text-slate-700 font-medium focus:outline-none"
                          />
                        </td>
                        <td className="py-3 px-3">
                          <input
                            type="text"
                            defaultValue={job.note || ''}
                            placeholder="Add note"
                            aria-label={`Note for ${job.company}`}
                            onBlur={(e) => {
                              const val = e.target.value.trim();
                              if (val !== (job.note || '')) {
                                handleQuickPatch(job.id, { note: val });
                              }
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') e.currentTarget.blur();
                            }}
                            className="w-40 rounded-lg border border-transparent hover:border-slate-200 focus:border-emerald-500 focus:bg-white bg-transparent px-2 py-1 text-xs text-slate-600 focus:outline-none"
                          />
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditModal(job)}
                            aria-label="Edit job"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(job.id)}
                            aria-label="Delete job"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer ml-1"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          /* Kanban View */
          <div className="overflow-x-auto pb-4">
            <div className="grid grid-flow-col auto-cols-[260px] sm:auto-cols-[280px] gap-4">
              {Object.entries(STATUS_META).map(([statusKey, meta]) => {
                const colJobs = filteredJobs.filter((j) => j.status === statusKey);
                return (
                  <div
                    key={statusKey}
                    className="rounded-2xl bg-slate-100/80 border border-slate-200 p-3 flex flex-col gap-3 min-h-[260px]"
                  >
                    <div className="flex items-center justify-between px-1">
                      <span className={`px-2.5 py-0.5 rounded-full border text-xs font-bold ${meta.badge}`}>
                        {meta.label}
                      </span>
                      <span className="text-xs font-bold text-slate-500">{colJobs.length}</span>
                    </div>

                    <div className="space-y-2.5">
                      {colJobs.map((job) => (
                        <div key={job.id} className="card p-3.5 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="font-semibold text-sm text-slate-900 truncate">
                                {job.position}
                              </p>
                              <p className="text-xs text-slate-500 truncate">{job.company}</p>
                            </div>
                            <div className="flex items-center gap-1 flex-shrink-0">
                              <button
                                type="button"
                                onClick={() => openEditModal(job)}
                                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                              >
                                <Pencil size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(job.id)}
                                className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-1.5 text-[11px] text-slate-600">
                            <span className="px-2 py-0.5 rounded bg-slate-100 capitalize">
                              {job.workMode}
                            </span>
                            {job.location && (
                              <span className="px-2 py-0.5 rounded bg-slate-100 truncate max-w-[120px]">
                                {job.location}
                              </span>
                            )}
                            {job.salary && (
                              <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold">
                                {job.salary}
                              </span>
                            )}
                          </div>

                          <select
                            value={job.status}
                            onChange={(e) => handleQuickPatch(job.id, { status: e.target.value })}
                            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-700"
                          >
                            {Object.entries(STATUS_META).map(([k, m]) => (
                              <option key={k} value={k}>
                                Move to: {m.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Job Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={editingJob ? 'Edit Job Application' : 'Add Job Application'}
        >
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl overflow-hidden animate-fade-in">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <h2 className="font-display text-lg font-bold text-slate-900">
                {editingJob ? 'Edit Job Application' : 'Add Job Application'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveJob} className="p-5 space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Company *</label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={form.company}
                    onChange={(e) => setForm({ ...form, company: e.target.value })}
                    placeholder="e.g. Google"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Position *</label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={form.position}
                    onChange={(e) => setForm({ ...form, position: e.target.value })}
                    placeholder="e.g. Full Stack Engineer"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Location</label>
                  <input
                    type="text"
                    maxLength={120}
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    placeholder="e.g. Lahore / Remote"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Work Mode</label>
                  <select
                    value={form.workMode}
                    onChange={(e) => setForm({ ...form, workMode: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-emerald-500 focus:outline-none"
                  >
                    {WORK_MODE_OPTIONS.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-emerald-500 focus:outline-none"
                  >
                    {Object.entries(STATUS_META).map(([k, m]) => (
                      <option key={k} value={k}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Date Applied</label>
                  <input
                    type="date"
                    value={form.dateApplied}
                    onChange={(e) => setForm({ ...form, dateApplied: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Estimated Salary
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={form.salary}
                  onChange={(e) => setForm({ ...form, salary: e.target.value })}
                  placeholder="e.g. $95,000/yr or 180k PKR/mo"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Note</label>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={form.note}
                  onChange={(e) => setForm({ ...form, note: e.target.value })}
                  placeholder="Recruiter contact, interview date, follow-up reminder..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              {modalError && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                  <AlertCircle size={15} className="flex-shrink-0" />
                  <span>{modalError}</span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-secondary text-xs px-4 py-2"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-primary text-xs px-5 py-2 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingJob ? 'Save Changes' : 'Add Job'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
