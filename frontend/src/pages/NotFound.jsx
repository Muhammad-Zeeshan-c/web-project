import { Link } from 'react-router-dom';
import { MainLayout } from '../layouts/MainLayout';

export const NotFound = () => (
  <MainLayout>
    <div className="max-w-xl mx-auto px-4 py-28 text-center">
      <p className="text-sm font-bold text-emerald-600 uppercase tracking-wider mb-2">404</p>
      <h1 className="font-display text-3xl font-bold text-slate-900 mb-3">Page Not Found</h1>
      <p className="text-slate-500 mb-8">
        The page you are looking for does not exist or has been moved.
      </p>
      <Link to="/" className="btn-primary">
        Back to Home
      </Link>
    </div>
  </MainLayout>
);
