import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Mic,
  MicOff,
  Keyboard,
  SkipForward,
  Send,
  ArrowRight,
  Lock,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { Loader } from '../components/Loader';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import {
  getInterviewSession,
  submitQuestionAnswer,
  skipInterviewQuestion,
  finishInterviewSession,
} from '../services/interviewService';

export const InterviewQuestion = () => {
  const { sessionId, questionNo } = useParams();
  const qNum = Number(questionNo);
  const navigate = useNavigate();

  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Mode lock per question: null until user starts typing or recording
  const [selectedMode, setSelectedMode] = useState('text');
  const [lockedMode, setLockedMode] = useState(null);
  const [typedAnswer, setTypedAnswer] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [markedResult, setMarkedResult] = useState(null);

  const speech = useSpeechRecognition();

  // Fetch the session only when sessionId changes (switching between questions is instant)
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    getInterviewSession(sessionId)
      .then((data) => {
        if (!active) return;
        if (data.status === 'completed') {
          navigate(`/interview-report/${sessionId}`, { replace: true });
          return;
        }
        setSession(data);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.error?.message || 'Could not load interview question.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [sessionId, navigate]);

  // Reset per-question UI state instantaneously when qNum changes
  useEffect(() => {
    setError('');
    setTypedAnswer('');
    setLockedMode(null);
    setSelectedMode('text');
    speech.reset();
    const q = session?.questions?.find((item) => item.no === qNum);
    setMarkedResult(q && (q.answeredAt || q.skipped) ? q : null);
  }, [qNum, session]);

  // Warn user before leaving an in-progress interview
  useEffect(() => {
    if (!session || session.status !== 'in_progress') return undefined;
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [session]);

  const currentQuestion = session?.questions?.find((q) => q.no === qNum);
  const totalQuestions = session?.totalQuestions || 0;
  const isLastQuestion = qNum >= totalQuestions;

  const handleSelectMode = (mode) => {
    if (lockedMode && lockedMode !== mode) return;
    setSelectedMode(mode);
  };

  const handleTextChange = (e) => {
    const val = e.target.value;
    setTypedAnswer(val);
    if (!lockedMode && val.trim().length > 0) {
      setLockedMode('text');
    }
  };

  const handleToggleVoice = () => {
    if (speech.isRecording) {
      speech.stop();
      return;
    }
    if (!lockedMode) {
      setLockedMode('voice');
      setSelectedMode('voice');
    }
    speech.start();
  };

  const handleSubmit = async () => {
    if (submitting) return;
    const answerMode = lockedMode || selectedMode;
    const rawText = answerMode === 'voice' ? speech.fullTranscript : typedAnswer;
    const answerText = rawText.trim();

    if (!answerText) {
      setError('Please provide an answer before submitting, or click Skip.');
      return;
    }

    if (speech.isRecording) speech.stop();
    setError('');
    setSubmitting(true);

    try {
      const saved = await submitQuestionAnswer(sessionId, {
        questionNo: qNum,
        answerMode,
        answerText,
      });
      setSession((prev) =>
        prev
          ? {
              ...prev,
              questions: prev.questions.map((item) =>
                item.no === qNum ? { ...item, ...saved.question } : item
              ),
            }
          : prev
      );
      if (isLastQuestion) {
        await handleFinish();
      } else {
        setSubmitting(false);
        navigate(`/interview/${sessionId}/q/${qNum + 1}`);
      }
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to save answer.');
      setSubmitting(false);
    }
  };

  const handleSkip = async () => {
    if (submitting) return;
    if (speech.isRecording) speech.stop();
    setError('');
    setSubmitting(true);

    try {
      await skipInterviewQuestion(sessionId, qNum);
      setSession((prev) =>
        prev
          ? {
              ...prev,
              questions: prev.questions.map((item) =>
                item.no === qNum ? { ...item, skipped: true, answeredAt: new Date().toISOString() } : item
              ),
            }
          : prev
      );
      if (isLastQuestion) {
        await handleFinish();
      } else {
        setSubmitting(false);
        navigate(`/interview/${sessionId}/q/${qNum + 1}`);
      }
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to skip question.');
      setSubmitting(false);
    }
  };

  const handleFinish = async () => {
    setFinishing(true);
    try {
      await finishInterviewSession(sessionId);
      navigate(`/interview-report/${sessionId}`, { replace: true });
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Could not finalize report.');
      setFinishing(false);
    }
  };

  const handleNext = () => {
    if (isLastQuestion) {
      handleFinish();
    } else {
      navigate(`/interview/${sessionId}/q/${qNum + 1}`);
    }
  };

  if (loading || finishing) {
    return (
      <DashboardLayout>
        <Loader
          message={finishing ? 'Generating your final interview report...' : 'Loading question...'}
          submessage={finishing ? 'Aggregating scores, charts, and adaptive memory.' : ''}
        />
      </DashboardLayout>
    );
  }

  if (!session || !currentQuestion) {
    return (
      <DashboardLayout>
        <div className="max-w-xl mx-auto px-4 py-20 text-center">
          <AlertCircle size={36} className="text-red-500 mx-auto mb-3" />
          <h1 className="font-display text-xl font-bold text-slate-900 mb-2">Question Not Found</h1>
          <p className="text-sm text-slate-500 mb-6">{error || 'Invalid question or session.'}</p>
          <button type="button" onClick={() => navigate('/interview')} className="btn-primary">
            Back to Interview Setup
          </button>
        </div>
      </DashboardLayout>
    );
  }

  const progressPct = Math.round((qNum / totalQuestions) * 100);

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-5 sm:space-y-6">
        {/* Progress Header */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-500">
            <span className="truncate max-w-[180px] sm:max-w-none">
              {session.position} • {session.mode.toUpperCase()}
            </span>
            <span>
              Question {qNum} of {totalQuestions}
            </span>
          </div>
          <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Question Card */}
        <div className="card p-4 sm:p-8 space-y-5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold">
              {currentQuestion.category}
            </span>
            <span
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold capitalize ${
                currentQuestion.difficulty === 'hard'
                  ? 'bg-red-50 text-red-700'
                  : currentQuestion.difficulty === 'medium'
                    ? 'bg-amber-50 text-amber-700'
                    : 'bg-emerald-50 text-emerald-700'
              }`}
            >
              {currentQuestion.difficulty}
            </span>
          </div>

          <h1 className="font-display text-lg sm:text-xl lg:text-2xl font-bold text-slate-900 leading-snug break-words">
            {currentQuestion.text}
          </h1>

          {/* If already answered/skipped on refresh, let user continue without showing marks early */}
          {markedResult ? (
            <div className="space-y-4 pt-2 border-t border-slate-100 animate-fade-in">
              <div className="flex items-center gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
                <CheckCircle2 size={20} className="text-emerald-600 flex-shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {markedResult.skipped ? 'Question Skipped' : 'Answer Saved'}
                  </p>
                  <p className="text-xs text-slate-500">
                    All answers are evaluated together when you finish the interview.
                  </p>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button type="button" onClick={handleNext} className="btn-primary px-6 py-3">
                  {isLastQuestion ? 'Finish & Evaluate All Answers' : 'Continue to Next Question'}
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-5 pt-2 border-t border-slate-100">
              {/* Mode Selector with Lock */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex rounded-xl bg-slate-100 p-1">
                  <button
                    type="button"
                    disabled={lockedMode === 'voice'}
                    onClick={() => handleSelectMode('text')}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                      selectedMode === 'text'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600'
                    }`}
                  >
                    <Keyboard size={14} />
                    Text Answer
                  </button>
                  <button
                    type="button"
                    disabled={lockedMode === 'text'}
                    onClick={() => handleSelectMode('voice')}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                      selectedMode === 'voice'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600'
                    }`}
                  >
                    <Mic size={14} />
                    Voice Answer
                  </button>
                </div>

                {lockedMode && (
                  <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                    <Lock size={12} /> Locked to {lockedMode} mode for this question
                  </span>
                )}
              </div>

              {selectedMode === 'text' ? (
                <textarea
                  rows={6}
                  maxLength={5000}
                  disabled={submitting}
                  value={typedAnswer}
                  onChange={handleTextChange}
                  placeholder="Type your answer clearly. Structure technical explanations with examples and behavioral answers using STAR..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-emerald-500 focus:outline-none"
                />
              ) : (
                <div className="space-y-4">
                  {!speech.isSupported ? (
                    <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
                      Web Speech API is not supported in this browser. Please use Chrome or Edge, or switch to Text mode.
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-col items-center justify-center p-6 rounded-2xl bg-slate-50 border border-slate-200">
                        <button
                          type="button"
                          onClick={handleToggleVoice}
                          disabled={submitting}
                          className={`w-16 h-16 rounded-full flex items-center justify-center text-white shadow-md transition-all cursor-pointer ${
                            speech.isRecording
                              ? 'bg-red-500 hover:bg-red-600 animate-pulse'
                              : 'bg-emerald-600 hover:bg-emerald-500'
                          }`}
                        >
                          {speech.isRecording ? <MicOff size={24} /> : <Mic size={24} />}
                        </button>
                        <p className="text-sm font-semibold text-slate-800 mt-3">
                          {speech.isRecording ? 'Listening... Click to stop' : 'Click microphone to record answer'}
                        </p>
                      </div>

                      {speech.error && (
                        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                          {speech.error}
                        </div>
                      )}

                      <div className="p-4 rounded-xl bg-white border border-slate-200 min-h-[110px]">
                        <p className="text-xs font-semibold text-slate-400 uppercase mb-1">
                          Live Transcript
                        </p>
                        <p className="text-sm text-slate-800 whitespace-pre-wrap">
                          {speech.fullTranscript || 'Your spoken answer will appear here...'}
                        </p>
                      </div>
                    </>
                  )}
                </div>
              )}

              {error && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                  <AlertCircle size={16} className="flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleSkip}
                  disabled={submitting}
                  className="btn-secondary text-xs px-4 py-2.5 disabled:opacity-50"
                >
                  <SkipForward size={14} />
                  Skip Question
                </button>

                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={submitting}
                  className="btn-primary px-6 py-2.5 disabled:opacity-50"
                >
                  <Send size={14} />
                  {submitting
                    ? 'Saving...'
                    : isLastQuestion
                      ? 'Submit & Finish'
                      : 'Submit & Next'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};
