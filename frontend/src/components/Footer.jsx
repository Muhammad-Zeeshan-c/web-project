import { Link } from 'react-router-dom';
import { Logo } from './Logo';

export const Footer = () => {
  return (
    <footer className="bg-slate-900 text-slate-400">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-2">
            <div className="mb-4">
              <Logo dark />
            </div>
            <p className="text-sm leading-relaxed text-slate-400 max-w-xs">
              Ace.IT helps candidates pass ATS screening and master technical &amp; HR interviews with adaptive AI feedback.
            </p>
          </div>

          <div>
            <h4 className="text-white text-sm font-semibold mb-4">Platform</h4>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/analyze" className="hover:text-white transition-colors">ATS Analyzer</Link></li>
              <li><Link to="/interview" className="hover:text-white transition-colors">Interview Prep</Link></li>
              <li><Link to="/history" className="hover:text-white transition-colors">History &amp; Reports</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-white text-sm font-semibold mb-4">Privacy &amp; AI</h4>
            <ul className="space-y-2.5 text-sm">
              <li className="text-slate-400">PDF text only (no raw PDF stored)</li>
              <li className="text-slate-400">Per-user isolated data</li>
              <li className="text-slate-400">Powered by OpenRouter AI</li>
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-800 mt-12 pt-6 flex items-center justify-center">
          <p className="text-sm text-slate-500">© {new Date().getFullYear()} Ace.IT. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};
