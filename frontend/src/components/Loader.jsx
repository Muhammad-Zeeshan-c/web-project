export const Loader = ({ message = 'Loading...', submessage = '' }) => (
  <div className="flex flex-col items-center justify-center py-16 px-4 text-center animate-fade-in">
    <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center mb-4">
      <div className="w-6 h-6 rounded-full border-3 border-emerald-500 border-t-transparent animate-spin" />
    </div>
    <p className="text-base font-semibold text-slate-800">{message}</p>
    {submessage && <p className="text-sm text-slate-500 mt-1 max-w-md">{submessage}</p>}
  </div>
);
