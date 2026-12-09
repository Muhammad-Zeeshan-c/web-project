import { Navbar } from '../components/Navbar';

export const DashboardLayout = ({ children }) => {
  return (
    <div className="min-h-screen bg-slate-50 overflow-x-hidden w-full">
      <Navbar />
      <div className="pt-16 min-w-0">
        {children}
      </div>
    </div>
  );
};
