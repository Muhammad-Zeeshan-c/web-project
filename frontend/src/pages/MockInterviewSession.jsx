import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Mic,
  MicOff,
  Keyboard,
  SkipForward,
  Send,
  Lock,
  AlertCircle,
  Clock,
  MessageSquarePlus,
} from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { Loader } from '../components/Loader';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { useAuth } from '../hooks/useAuth';
import { getInterviewSession } from '../services/interviewService';
import { submitMockStep } from '../services/mockInterviewService';

const formatTime = (sec) => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
};

export const MockInterviewSession = () => {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const { updateTokens } = useAuth();

  const [session, setSession] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [selectedMode, setSelectedMode] = useState('text');
  const [lockedMode, setLockedMode] = useState(null);
  const [typedAnswer, setTypedAnswer] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(90);

  const speech = useSpeechRecognition();
  const autoSubmittedRef = useRef(false);

  const resetForQuestion = useCallback(
    (q) => {
      autoSubmittedRef.current = false;
      setCurrentQuestion(q);
      setSecondsLeft(q.timeLimitSeconds || 90);
      setTypedAnswer('');
      setLockedMode(null);
      setSelectedMode('text');
      setError('');
      speech.reset();
    },
    [speech]
  );

  useEffect(() => {
    let active = true;
    setLoading(true);
    getInterviewSession(sessionId)
      .then((data) => {
        if (!active) return;
        if (data.status === 'completed') {
          navigate(`/interview-report/${sessionId}`, { replace: true });
          return;
        }
        setSession(data);
        const pending = data.questions?.find((q) => !q.answeredAt && !q.skipped);
        if (!pending) {
          navigate(`/interview-report/${sessionId}`, { replace: true });
          return;
        }
        resetForQuestion(pending);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.error?.message || 'Could not load mock interview.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [sessionId, navigate]);

  const sendStep = useCallback(
    async ({ timedOut = false, skipped = false } = {}) => {
      if (submitting || !currentQuestion) return;
      if (speech.isRecording) speech.stop();

      const answerMode = lockedMode || selectedMode;
      const rawText = answerMode === 'voice' ? speech.fullTranscript : typedAnswer;
      const answerText = skipped ? '' : rawText.trim();

      if (!skipped && !timedOut && !answerText) {
        setError('Please enter an answer before submitting, or click Skip.');
        return;
      }

      setError('');
      setSubmitting(true);

      try {
        const res = await submitMockStep(sessionId, {
          questionNo: currentQuestion.no,
          answerMode,
          answerText,
          timedOut,
          skipped,
        });

        if (typeof res.tokensRemaining === 'number') {
          updateTokens(res.tokensRemaining);
        }

        if (res.completed) {
          navigate(`/interview-report/${sessionId}`, { replace: true });
          return;
        }

        resetForQuestion(res.nextQuestion);
      } catch (err) {
        setError(err.response?.data?.error?.message || 'Failed to submit answer.');
        autoSubmittedRef.current = false;
      } finally {
        setSubmitting(false);
      }
    },
    [
      submitting,
      currentQuestion,
      speech,
      lockedMode,
      selectedMode,
      typedAnswer,
      sessionId,
      updateTokens,
      navigate,
      resetForQuestion,
    ]
  );

  // Countdown timer per question + auto-submit on 0
  useEffect(() => {
    if (loading || submitting || !currentQuestion) return undefined;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          if (!autoSubmittedRef.current) {
            autoSubmittedRef.current = true;
            sendStep({ timedOut: true });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [loading, submitting, currentQuestion, sendStep]);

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

  if (loading) {
    return (
      <DashboardLayout>
        <Loader message="Loading live mock interview..." />
      </DashboardLayout>
    );
  }

  if (!session || !currentQuestion) {
    return (
      <DashboardLayout>
        <div className="max-w-xl mx-auto px-4 py-20 text-center">
          <AlertCircle size={36} className="text-red-500 mx-auto mb-3" />
          <p className="text-sm text-slate-500 mb-4">{error || 'Session unavailable.'}</p>
          <button type="button" onClick={() => navigate('/mock-interview')} className="btn-primary">
            Back to Mock Interview Setup
          </button>
        </div>
      </DashboardLayout>
    );
  }

  const isLowTime = secondsLeft <= 15;

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-5 sm:space-y-6">
        {/* Header with Timer */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-500 uppercase truncate">
              {session.position} • {session.mode}
            </p>
            <p className="text-sm font-bold text-slate-900">
              Question #{currentQuestion.no} <span className="text-slate-400 font-normal">(Max 20)</span>
            </p>
          </div>

          <div
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full text-xs sm:text-sm font-bold border ${
              isLowTime
                ? 'bg-red-50 text-red-700 border-red-200 animate-pulse'
                : 'bg-slate-900 text-white border-slate-900'
            }`}
          >
            <Clock size={15} />
            <span>{formatTime(secondsLeft)}</span>
          </div>
        </div>

        <div className="card p-4 sm:p-8 space-y-5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold">
              {currentQuestion.category}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold capitalize">
              {currentQuestion.difficulty}
            </span>
            {currentQuestion.isFollowUp && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold">
                <MessageSquarePlus size={12} /> Follow-up Question
              </span>
            )}
          </div>

          <h1 className="font-display text-lg sm:text-xl lg:text-2xl font-bold text-slate-900 leading-snug break-words">
            {currentQuestion.text}
          </h1>

          {/* Text / Voice Lock */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <div className="inline-flex rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                disabled={lockedMode === 'voice' || submitting}
                onClick={() => setSelectedMode('text')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-45 ${
                  selectedMode === 'text' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                <Keyboard size={14} /> Text
              </button>
              <button
                type="button"
                disabled={lockedMode === 'text' || submitting}
                onClick={() => setSelectedMode('voice')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-45 ${
                  selectedMode === 'voice' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                <Mic size={14} /> Voice
              </button>
            </div>
            {lockedMode && (
              <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                <Lock size={12} /> Locked to {lockedMode}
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
              placeholder="Answer before the timer expires (your answer auto-submits when time ends)..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 focus:bg-white focus:border-emerald-500 focus:outline-none"
            />
          ) : (
            <div className="space-y-3">
              {!speech.isSupported ? (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
                  Web Speech API is not supported in this browser. Use Chrome or Edge, or switch to Text mode.
                </div>
              ) : (
                <>
                  <div className="flex flex-col items-center p-5 rounded-2xl bg-slate-50 border border-slate-200">
                    <button
                      type="button"
                      onClick={handleToggleVoice}
                      disabled={submitting}
                      className={`w-14 h-14 rounded-full flex items-center justify-center text-white cursor-pointer ${
                        speech.isRecording ? 'bg-red-500 animate-pulse' : 'bg-emerald-600'
                      }`}
                    >
                      {speech.isRecording ? <MicOff size={22} /> : <Mic size={22} />}
                    </button>
                    <p className="text-xs font-semibold text-slate-700 mt-2">
                      {speech.isRecording ? 'Listening... Click to stop' : 'Click to record'}
                    </p>
                  </div>
                  {speech.error && (
                    <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                      {speech.error}
                    </div>
                  )}
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200 min-h-[90px] text-sm text-slate-800">
                    {speech.fullTranscript || 'Live transcript appears here...'}
                  </div>
                </>
              )}
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              disabled={submitting}
              onClick={() => sendStep({ skipped: true })}
              className="btn-secondary text-xs px-4 py-2.5 disabled:opacity-50"
            >
              <SkipForward size={14} /> Skip
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => sendStep()}
              className="btn-primary px-6 py-2.5 disabled:opacity-50"
            >
              <Send size={14} />
              {submitting ? 'AI Reviewing & Preparing Next...' : 'Submit Answer'}
            </button>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
