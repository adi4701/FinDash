import { NavLink, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { LayoutGrid, ArrowLeftRight, Activity, ScrollText, Users, LogOut, X } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { getInitials } from '../../utils/finance';

export function BrandMark({ inverted = false }) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="2"
          y="2"
          width="20"
          height="20"
          rx="5"
          className={inverted ? 'fill-white' : 'fill-zinc-950 dark:fill-white'}
        />
        <path
          d="M7 15.5V11.5M12 15.5V8.5M17 15.5V10"
          className={inverted ? 'stroke-[#09090B]' : 'stroke-white dark:stroke-[#09090B]'}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
      <span
        className={clsx(
          'text-base font-semibold tracking-tight',
          inverted ? 'text-white' : 'text-zinc-950 dark:text-white'
        )}
        style={{ fontFamily: 'var(--font-display)' }}
      >
        FinDash
      </span>
    </span>
  );
}

const ROLE_LABELS = {
  admin: 'Admin',
  analyst: 'Analyst',
  viewer: 'Viewer',
};

export function Sidebar({ isOpen = false, onClose }) {
  const { user, logout } = useAuth();

  const navLinks = [
    { name: 'Overview', path: '/dashboard', icon: LayoutGrid, roles: ['viewer', 'analyst', 'admin'] },
    { name: 'Records', path: '/records', icon: ArrowLeftRight, roles: ['analyst', 'admin'] },
    { name: 'Intelligence', path: '/insights', icon: Activity, roles: ['viewer', 'analyst', 'admin'] },
    { name: 'Audit Trail', path: '/audit', icon: ScrollText, roles: ['analyst', 'admin'] },
    { name: 'Team', path: '/users', icon: Users, roles: ['admin'] },
  ];

  const allowedLinks = navLinks.filter((link) => link.roles.includes(user?.role));

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white dark:bg-zinc-950 border-r border-zinc-200 dark:border-zinc-800 w-60 transition-colors">
      <div className="h-14 px-5 flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 shrink-0">
        <Link to="/" onClick={onClose} className="inline-flex">
          <BrandMark />
        </Link>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="lg:hidden p-1.5 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white rounded-md"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <nav aria-label="Primary" className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {allowedLinks.map((link) => (
          <NavLink
            key={link.path}
            to={link.path}
            end={link.path === '/dashboard'}
            onClick={onClose}
            className={({ isActive }) =>
              twMerge(
                clsx(
                  'flex items-center gap-2.5 px-3 py-2 rounded-md text-sm font-medium whitespace-nowrap transition-colors',
                  isActive
                    ? 'bg-zinc-100 dark:bg-zinc-800/80 text-zinc-950 dark:text-white'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-50 dark:hover:bg-zinc-900'
                )
              )
            }
          >
            <link.icon className="w-4 h-4 shrink-0" />
            <span>{link.name}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t border-zinc-200 dark:border-zinc-800 shrink-0">
        <div className="flex items-center gap-2.5 px-2 py-2">
          <div className="w-8 h-8 rounded-md bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-medium flex items-center justify-center shrink-0">
            {getInitials(user?.name)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-zinc-950 dark:text-zinc-100 truncate">
              {user?.name}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
              {ROLE_LABELS[user?.role] || user?.role}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={logout}
          className="mt-1 w-full flex items-center gap-2 px-2.5 py-2 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-900 rounded-md whitespace-nowrap transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5 shrink-0" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:flex shrink-0 h-screen sticky top-0">{sidebarContent}</aside>

      {isOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-zinc-950/35 dark:bg-black/65"
            aria-hidden="true"
            onClick={onClose}
          />
          <aside className="relative z-50 h-full">{sidebarContent}</aside>
        </div>
      )}
    </>
  );
}
