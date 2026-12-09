import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle,
  BarChart2,
  MessageSquare,
  Target,
  Zap,
  Shield,
  TrendingUp,
  Star,
} from 'lucide-react';
import { MainLayout } from '../layouts/MainLayout';

const features = [
  {
    icon: BarChart2,
    title: 'ATS Score Breakdown',
    description: 'Get a detailed score across keyword match rate, formatting compliance, and impact metrics.',
    color: 'emerald',
  },
  {
    icon: Target,
    title: 'Missing Keyword Detection',
    description: 'Identify exactly which high-value keywords are absent relative to your target role or JD.',
    color: 'blue',
  },
  {
    icon: MessageSquare,
    title: 'Adaptive Mock Interviews',
    description: 'Practice realistic Technical, HR, or Mixed interviews generated directly from your CV.',
    color: 'violet',
  },
  {
    icon: Zap,
    title: 'Instant Actionable Fixes',
    description: 'Receive prioritized recommendations so you know exactly what to improve first.',
    color: 'amber',
  },
  {
    icon: Shield,
    title: 'ATS Parseability Check',
    description: 'Spot tables, columns, missing contact info, or formatting pitfalls before applying.',
    color: 'red',
  },
  {
    icon: TrendingUp,
    title: 'Voice & Analytics Report',
    description: 'Answer by text or voice, and review radar dimension charts with model answers.',
    color: 'teal',
  },
];

const stats = [
  { value: '1,000', label: 'free starter tokens on signup' },
  { value: 'Text + Voice', label: 'flexible answer modes' },
  { value: '0-100', label: 'detailed ATS scoring' },
  { value: 'Adaptive', label: 'AI memory avoids repeats' },
];

const steps = [
  { step: '01', title: 'Sign In & Upload PDF', desc: 'Sign in with Google to get 1,000 tokens and upload your PDF resume.' },
  { step: '02', title: 'Review Your ATS Score', desc: 'Get an instant breakdown of strengths, missing keywords, and compliance.' },
  { step: '03', title: 'Launch Mock Interview', desc: 'Transition straight from your analysis into a tailored mock interview.' },
  { step: '04', title: 'Analyze Your Report', desc: 'Track per-question scores, dimension radar charts, and improvement tips.' },
];

const iconColorMap = {
  emerald: 'bg-emerald-50 text-emerald-600',
  blue: 'bg-blue-50 text-blue-600',
  violet: 'bg-violet-50 text-violet-600',
  amber: 'bg-amber-50 text-amber-600',
  red: 'bg-red-50 text-red-600',
  teal: 'bg-teal-50 text-teal-600',
};

const SampleResumeCard = () => (
  <div className="card-elevated p-5 max-w-xs mx-auto">
    <div className="flex items-start justify-between mb-4">
      <div>
        <div className="h-3 bg-slate-800 rounded w-24 mb-1.5" />
        <div className="h-2.5 bg-slate-300 rounded w-36" />
      </div>
      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-700 to-slate-900 flex items-center justify-center">
        <span className="text-white text-xs font-bold">ACE</span>
      </div>
    </div>
    <div className="space-y-2 mb-4">
      <div className="h-2 bg-slate-100 rounded w-full" />
      <div className="h-2 bg-slate-100 rounded w-5/6" />
      <div className="h-2 bg-slate-100 rounded w-4/6" />
    </div>
    <div className="border-t border-slate-100 pt-3 mb-3">
      <div className="h-2.5 bg-slate-700 rounded w-20 mb-2" />
      <div className="space-y-1.5">
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 flex-shrink-0" />
          <div className="h-2 bg-slate-100 rounded flex-1" />
        </div>
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 flex-shrink-0" />
          <div className="h-2 bg-slate-100 rounded flex-1 w-5/6" />
        </div>
      </div>
    </div>
    <div className="flex items-center justify-between p-2.5 bg-emerald-50 rounded-xl border border-emerald-100">
      <span className="text-xs font-medium text-emerald-700">ATS Score</span>
      <div className="flex items-center gap-1.5">
        <div className="w-16 h-1.5 bg-emerald-200 rounded-full overflow-hidden">
          <div className="w-[82%] h-full bg-emerald-500 rounded-full" />
        </div>
        <span className="text-sm font-bold text-emerald-700">82</span>
      </div>
    </div>
  </div>
);

export const Home = () => {
  const navigate = useNavigate();

  return (
    <MainLayout>
      <section className="relative bg-mesh overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-slate-50/80 to-white pointer-events-none" />
        <div className="relative max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-10 pb-14 sm:pt-16 sm:pb-20 lg:pt-28 lg:pb-32">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center">
            <div className="animate-slide-up min-w-0">
              <div className="section-label mb-5 sm:mb-6 text-[10px] sm:text-xs">
                <Star size={12} />
                Ace.IT — ATS Analyzer &amp; AI Interview Coach
              </div>
              <h1 className="font-display text-2xl sm:text-4xl md:text-5xl lg:text-[56px] font-bold text-slate-900 leading-[1.12] tracking-tight mb-5 sm:mb-6">
                Pass the ATS Filter.{' '}
                <span className="text-emerald-600">Ace</span> Every Interview.
              </h1>
              <p className="text-sm sm:text-base lg:text-lg text-slate-500 leading-relaxed mb-6 sm:mb-8 max-w-xl">
                Upload your PDF resume for an instant AI-powered ATS audit, then practice realistic Technical &amp; HR mock interviews tailored to your CV and target role.
              </p>
              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 mb-6 sm:mb-8">
                <button onClick={() => navigate('/analyze')} className="btn-primary text-sm sm:text-base px-5 sm:px-7 py-3 sm:py-3.5 w-full sm:w-auto">
                  Analyze My Resume <ArrowRight size={18} />
                </button>
                <button onClick={() => navigate('/interview')} className="btn-outline text-sm sm:text-base px-5 sm:px-7 py-3 sm:py-3.5 w-full sm:w-auto">
                  Prepare for Interview
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500">
                {['1,000 free starter tokens', 'Voice & Text answers', 'No repeat questions'].map((item) => (
                  <div key={item} className="flex items-center gap-1.5">
                    <CheckCircle size={14} className="text-emerald-500" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col items-center gap-6 animate-fade-in">
              <SampleResumeCard />
            </div>
          </div>
        </div>
      </section>

      <section className="bg-slate-900 py-10 sm:py-14">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8">
            {stats.map((stat) => (
              <div key={stat.label} className="text-center">
                <p className="font-display text-xl sm:text-2xl md:text-3xl font-bold text-white mb-1">{stat.value}</p>
                <p className="text-xs sm:text-sm text-slate-400">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-20 lg:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="text-center mb-10 sm:mb-14">
            <div className="section-label mx-auto mb-4">Two Core Modes</div>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 mb-3 sm:mb-4">
              Built for Serious Job Seekers
            </h2>
            <p className="text-slate-500 text-sm sm:text-base lg:text-lg max-w-xl mx-auto">
              From resume parsing to adaptive interview coaching, Ace.IT covers your entire application pipeline.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <div key={feature.title} className="card p-6 hover:shadow-md transition-shadow duration-300 group">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${iconColorMap[feature.color]}`}>
                    <Icon size={20} />
                  </div>
                  <h3 className="font-semibold text-slate-900 text-base mb-2 group-hover:text-emerald-700 transition-colors">
                    {feature.title}
                  </h3>
                  <p className="text-sm text-slate-500 leading-relaxed">{feature.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-20 lg:py-24 bg-slate-50">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="text-center mb-10 sm:mb-14">
            <div className="section-label mx-auto mb-4">How It Works</div>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 mb-4">
              From Upload to Offer in 4 Steps
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {steps.map((s, i) => (
              <div key={s.step} className="relative">
                {i < steps.length - 1 && (
                  <div
                    className="hidden lg:block absolute top-8 left-full w-full h-px bg-slate-200 z-0"
                    style={{ width: 'calc(100% - 2rem)' }}
                  />
                )}
                <div className="card p-6 relative z-10 h-full">
                  <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center font-display font-bold text-sm mb-4">
                    {s.step}
                  </div>
                  <h3 className="font-semibold text-slate-900 mb-2">{s.title}</h3>
                  <p className="text-sm text-slate-500 leading-relaxed">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-20 bg-slate-900">
        <div className="max-w-3xl mx-auto px-3 sm:px-6 lg:px-8 text-center">
          <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-4">
            Ready to Ace Your Next Interview?
          </h2>
          <p className="text-slate-400 text-sm sm:text-base lg:text-lg mb-8">
            Sign in with Google to claim 1,000 starter tokens and run your first ATS check.
          </p>
          <button
            onClick={() => navigate('/analyze')}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 sm:px-8 py-3.5 sm:py-4 rounded-xl bg-emerald-600 text-white font-semibold text-sm sm:text-base hover:bg-emerald-500 transition-colors duration-200 shadow-lg hover:shadow-emerald-500/25 cursor-pointer"
          >
            Get Started with Ace.IT <ArrowRight size={18} />
          </button>
        </div>
      </section>
    </MainLayout>
  );
};
