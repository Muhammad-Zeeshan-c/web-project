import { useState } from 'react';
import { X, Sparkles, Download, Printer, Coins, AlertCircle } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { generateCoverLetter } from '../services/analyzeService';
import { exportCoverLetterPdf } from '../utils/exportPdf';

export const CoverLetterModal = ({ analysis, onClose }) => {
  const { tokens, costs, updateTokens } = useAuth();
  const cost = costs.COVER_LETTER_COST ?? 25;
  const hasEnoughTokens = tokens >= cost;

  const [jobTitle, setJobTitle] = useState(analysis?.result?.detectedRole || 'Software Engineer');
  const [companyName, setCompanyName] = useState('');
  const [jobId, setJobId] = useState('');
  const [recruiterTitle, setRecruiterTitle] = useState('Hiring Manager');
  const [tone, setTone] = useState('formal');
  const [jobDescription, setJobDescription] = useState(analysis?.jobDescription || '');

  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [letter, setLetter] = useState(null);

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!jobTitle.trim() || !companyName.trim() || !hasEnoughTokens || generating) return;

    setError('');
    setGenerating(true);

    try {
      const data = await generateCoverLetter(analysis.id, {
        jobTitle: jobTitle.trim(),
        companyName: companyName.trim(),
        jobId: jobId.trim(),
        recruiterTitle: recruiterTitle.trim() || 'Hiring Manager',
        jobDescription: jobDescription.trim(),
        tone,
      });

      if (typeof data.tokensRemaining === 'number') {
        updateTokens(data.tokensRemaining);
      }
      setLetter(data.coverLetter);
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to generate cover letter.');
    } finally {
      setGenerating(false);
    }
  };

  const updateParagraph = (key, value) => {
    setLetter((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Generate Cover Letter"
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              AI Cover Letter Generator
            </h2>
            <p className="text-xs text-slate-500">
              Tailored from your CV ({analysis.fileName}) in standard 4-paragraph business format
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {!letter ? (
            <form id="cover-letter-form" onSubmit={handleGenerate} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Job Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g. Full Stack Developer"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:bg-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Company Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g. Acme Tech"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:bg-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Job ID <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <input
                    type="text"
                    value={jobId}
                    onChange={(e) => setJobId(e.target.value)}
                    placeholder="e.g. REQ-2026-01"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:bg-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Recruiter / Salutation Name
                  </label>
                  <input
                    type="text"
                    value={recruiterTitle}
                    onChange={(e) => setRecruiterTitle(e.target.value)}
                    placeholder="Hiring Manager"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:bg-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-slate-700 mb-1.5">Tone</span>
                <div className="grid grid-cols-3 gap-2">
                  {['formal', 'friendly', 'confident'].map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTone(t)}
                      className={`py-2 rounded-xl border text-xs font-semibold capitalize cursor-pointer ${
                        tone === t
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                          : 'border-slate-200 bg-white text-slate-600'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Job Description <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <textarea
                  rows={4}
                  maxLength={6000}
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Paste the job description to tailor the cover letter..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:bg-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              {!hasEnoughTokens && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                  <AlertCircle size={15} />
                  <span>
                    Insufficient tokens: Cover letter requires <strong>{cost}</strong> tokens (available: {tokens}).
                  </span>
                </div>
              )}

              {error && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                  <AlertCircle size={15} />
                  <span>{error}</span>
                </div>
              )}
            </form>
          ) : (
            <div className="space-y-4 text-sm text-slate-800">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                <p className="font-bold text-slate-900 text-sm">
                  {letter.candidateDetails?.name}
                </p>
                <p className="text-slate-600">
                  {[letter.candidateDetails?.address, letter.candidateDetails?.phone, letter.candidateDetails?.email]
                    .filter(Boolean)
                    .join(' • ')}
                </p>
                <p className="text-slate-500 pt-1">{letter.date}</p>
                <div className="pt-1">
                  <p className="font-semibold text-slate-800">{letter.employerDetails?.companyName}</p>
                  <p className="text-slate-600">{letter.employerDetails?.recruiterTitle}</p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Subject</label>
                <input
                  type="text"
                  value={letter.subjectLine}
                  onChange={(e) => updateParagraph('subjectLine', e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold"
                />
              </div>

              {[
                ['paragraph1Reason', 'Paragraph 1 — Reason'],
                ['paragraph2Interest', 'Paragraph 2 — Interest'],
                ['paragraph3Persuasion', 'Paragraph 3 — Persuasion'],
                ['paragraph4Closing', 'Paragraph 4 — Action & Closing'],
              ].map(([key, label]) => (
                <div key={key}>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">{label}</label>
                  <textarea
                    rows={3}
                    value={letter[key]}
                    onChange={(e) => updateParagraph(key, e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm leading-relaxed focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-slate-100 bg-slate-50">
          {!letter ? (
            <>
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                <Coins size={14} className="text-emerald-600" />
                Cost: <strong>{cost} tokens</strong> (Balance: {tokens})
              </span>
              <button
                type="submit"
                form="cover-letter-form"
                disabled={!companyName.trim() || !jobTitle.trim() || !hasEnoughTokens || generating}
                className="btn-primary text-xs px-5 py-2.5 disabled:opacity-50"
              >
                <Sparkles size={14} className={generating ? 'animate-spin' : ''} />
                {generating ? 'Generating Cover Letter...' : 'Generate Cover Letter'}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setLetter(null)}
                className="btn-secondary text-xs px-4 py-2"
              >
                Regenerate
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => exportCoverLetterPdf(letter, { print: true })}
                  className="btn-outline text-xs px-4 py-2"
                >
                  <Printer size={14} /> Print PDF
                </button>
                <button
                  type="button"
                  onClick={() => exportCoverLetterPdf(letter, { print: false })}
                  className="btn-primary text-xs px-4 py-2"
                >
                  <Download size={14} /> Download PDF
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
