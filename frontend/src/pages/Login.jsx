import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ShieldCheck, Sparkles, AlertCircle } from 'lucide-react';
import { MainLayout } from '../layouts/MainLayout';
import { Logo } from '../components/Logo';
import { useAuth } from '../hooks/useAuth';

export const Login = () => {
  const { signInWithGoogle, isAuthenticated, authError } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const location = useLocation();

  const redirectTo = location.state?.from?.pathname
    ? `${location.state.from.pathname}${location.state.from.search || ''}`
    : '/analyze';

  useEffect(() => {
    if (isAuthenticated) {
      navigate(redirectTo, { replace: true });
    }
  }, [isAuthenticated, navigate, redirectTo]);

  const handleGoogleLogin = async () => {
    setError('');
    setSubmitting(true);
    try {
      await signInWithGoogle();
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Google sign-in failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MainLayout>
      <div className="min-h-[calc(100vh-14rem)] flex items-center justify-center px-3 sm:px-4 py-10 sm:py-16 bg-slate-50">
        <div className="w-full max-w-md card-elevated p-5 sm:p-8 text-center animate-fade-in">
          <div className="flex justify-center mb-5 sm:mb-6">
            <Logo to="" />
          </div>

          <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 mb-2">
            Sign in to Ace.IT
          </h1>
          <p className="text-sm text-slate-500 mb-6">
            New accounts receive <span className="font-semibold text-emerald-600">1,000 free tokens</span> to analyze CVs and practice AI interviews.
          </p>

          {(error || authError) && (
            <div className="flex items-start gap-2 text-left p-3 mb-5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
              <span>{error || authError}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={submitting}
            className="w-full flex items-center justify-center gap-3 px-5 py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm transition-colors disabled:opacity-60 cursor-pointer"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#EA4335"
                d="M12 5c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 1.09 14.97 0 12 0 7.31 0 3.26 2.69 1.29 6.61l3.66 2.84C5.81 6.86 8.65 5 12 5z"
              />
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.7 2.87c2.16-2 3.72-4.94 3.72-8.69z"
              />
              <path
                fill="#FBBC05"
                d="M4.95 14.55c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09L1.29 7.53C.47 9.16 0 10.99 0 12.46s.47 3.3 1.29 4.93l3.66-2.84z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.7-2.87c-1.08.72-2.45 1.16-4.23 1.16-3.35 0-6.19-1.86-7.05-4.45l-3.66 2.84C3.26 21.31 7.31 24 12 24z"
              />
            </svg>
            {submitting ? 'Signing in...' : 'Continue with Google'}
          </button>

          <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-center gap-4 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck size={13} className="text-emerald-500" /> Firebase Auth
            </span>
            <span className="inline-flex items-center gap-1">
              <Sparkles size={13} className="text-emerald-500" /> Private &amp; Isolated
            </span>
          </div>
        </div>
      </div>
    </MainLayout>
  );
};
