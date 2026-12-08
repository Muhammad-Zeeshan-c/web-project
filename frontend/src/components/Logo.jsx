import { Link } from 'react-router-dom';

/**
 * Ace.IT brand logo with geometric mark + wordmark.
 * @param {{ dark?: boolean, to?: string }} props
 */
export const Logo = ({ dark = false, to = '/' }) => {
  const content = (
    <span className="inline-flex items-center gap-2.5 group select-none">
      <span className="w-9 h-9 rounded-xl bg-slate-900 flex items-center justify-center shadow-sm ring-1 ring-slate-900/10 group-hover:bg-emerald-600 transition-colors duration-200">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          {/* Stylized "A" peak + checkmark accent representing Ace.IT */}
          <path
            d="M12 3.5L20 19.5H16.2L14.6 16H9.4L7.8 19.5H4L12 3.5Z"
            fill="#10b981"
            className="group-hover:fill-white transition-colors duration-200"
          />
          <path
            d="M12 8.2L10.3 13H13.7L12 8.2Z"
            fill="#0f172a"
            className="group-hover:fill-emerald-600 transition-colors duration-200"
          />
        </svg>
      </span>
      <span
        className={`font-display font-bold tracking-tight text-lg ${
          dark ? 'text-white' : 'text-slate-900'
        }`}
      >
        Ace<span className="text-emerald-500">.IT</span>
      </span>
    </span>
  );

  if (!to) return content;
  return <Link to={to}>{content}</Link>;
};
