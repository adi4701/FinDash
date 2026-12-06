import { useState } from 'react';
import { Outlet, Navigate, useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Sidebar } from './Sidebar';
import { ThemeToggle } from '../ThemeToggle';

const ROUTE_TITLES = {
  '/dashboard': 'Overview',
  '/records': 'Financial Records',
  '/insights': 'Financial Intelligence',
  '/audit': 'Audit Trail',
  '/users': 'Team & Access',
};

export function DashboardLayout() {
  const { user, isLoading } = useAuth();
  const location = useLocation();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFAFB] dark:bg-[#09090B] text-sm text-zinc-500 dark:text-zinc-400">
        Loading workspace...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const pageTitle = ROUTE_TITLES[location.pathname] || 'Overview';

  return (
    <div className="flex min-h-screen bg-[#FAFAFB] dark:bg-[#09090B] text-zinc-950 dark:text-zinc-50 transition-colors">
      <Sidebar isOpen={mobileNavOpen} onClose={() => setMobileNavOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-14 bg-white/95 dark:bg-zinc-950/90 backdrop-blur-sm border-b border-zinc-200 dark:border-zinc-800 px-4 sm:px-8 flex items-center justify-between gap-4 transition-colors">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 -ml-2 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white rounded-md"
            >
              <Menu className="w-5 h-5" />
            </button>
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-zinc-500 dark:text-zinc-400 whitespace-nowrap">FinDash</span>
              <span className="text-zinc-300 dark:text-zinc-700" aria-hidden="true">/</span>
              <span className="font-medium text-zinc-950 dark:text-zinc-100 truncate">
                {pageTitle}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400 shrink-0 whitespace-nowrap">
            <span className="hidden sm:inline">{user.email}</span>
            <ThemeToggle />
          </div>
        </header>

        <main className="flex-1 w-full">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
