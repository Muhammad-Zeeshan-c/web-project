import { Coins } from 'lucide-react';

export const TokenBadge = ({ tokens = 0 }) => {
  const isLow = tokens < 50;
  return (
    <div
      title="Available Ace.IT tokens"
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border ${
        isLow
          ? 'bg-amber-50 text-amber-700 border-amber-200'
          : 'bg-emerald-50 text-emerald-700 border-emerald-200'
      }`}
    >
      <Coins size={13} />
      <span>{tokens.toLocaleString()}</span>
      <span className="hidden sm:inline font-normal opacity-80">tokens</span>
    </div>
  );
};
