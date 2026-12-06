import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import api from '../api/axios';
import { BrandMark } from '../components/layout/Sidebar';
import { ThemeToggle } from '../components/ThemeToggle';

export default function Login() {
  const [email, setEmail] = useState('admin@findash.local');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [checkingSetup, setCheckingSetup] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, bootstrapAdmin } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    api
      .get('/auth/bootstrap-status')
      .then((res) => {
        if (!active) return;
        setNeedsSetup(Boolean(res?.data?.needsSetup));
        if (res?.data?.defaultEmail) {
          setEmail(res.data.defaultEmail);
        }
      })
      .catch(() => {
        if (active) setNeedsSetup(false);
      })
      .finally(() => {
        if (active) setCheckingSetup(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (needsSetup) {
        await bootstrapAdmin({ email, password });
      } else {
        await login(email, password);
      }
      navigate('/dashboard');
    } catch (err) {
      const firstIssue = Array.isArray(err?.errors) && err.errors[0]?.message;
      const apiMsg = firstIssue || err?.message;
      setError(apiMsg || 'Authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-white dark:bg-zinc-950 transition-colors">
      {/* Editorial Dark Left Panel */}
      <section className="hidden lg:flex lg:col-span-7 flex-col justify-between bg-[#09090B] text-white p-12 xl:p-16 relative overflow-hidden lg:border-r lg:border-zinc-800/80">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />

        <div className="relative z-10">
          <Link to="/" className="inline-flex">
            <BrandMark inverted />
          </Link>
        </div>

        <div className="relative z-10 max-w-lg space-y-8">
          <div className="space-y-4">
            <h1 className="text-4xl xl:text-[42px] font-semibold tracking-tight leading-[1.12] text-white">
              Financial clarity with role-scoped control.
            </h1>
            <p className="text-base text-zinc-400 leading-relaxed">
              Track organization-wide inflows, expenses, and category trends in a structured ledger with strict viewer, analyst, and admin access boundaries.
            </p>
          </div>

          <div className="border-t border-zinc-800 pt-8 space-y-5">
            <div className="grid grid-cols-3 gap-6">
              <div>
                <p className="text-xs text-zinc-400">Cashflow View</p>
                <p className="mt-1 text-sm font-medium text-zinc-100">Monthly & category rollups</p>
              </div>
              <div>
                <p className="text-xs text-zinc-400">Ledger Precision</p>
                <p className="mt-1 text-sm font-medium text-zinc-100">Filtered & sorted entries</p>
              </div>
              <div>
                <p className="text-xs text-zinc-400">Access Matrix</p>
                <p className="mt-1 text-sm font-medium text-zinc-100">Viewer, Analyst, Admin</p>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-3 text-xs text-zinc-500">
          <span>FinDash Workspace</span>
          <span aria-hidden="true">·</span>
          <span>Structured Financial Operations</span>
        </div>
      </section>

      {/* Crisp Authentication Panel */}
      <section className="lg:col-span-5 flex flex-col justify-between p-6 sm:p-12 bg-white dark:bg-zinc-950 transition-colors">
        <div className="flex items-center justify-between lg:justify-end gap-4">
          <div className="lg:hidden">
            <Link to="/" className="inline-flex">
              <BrandMark />
            </Link>
          </div>
          <ThemeToggle />
        </div>

        <div className="my-auto w-full max-w-[380px] mx-auto py-12">
          <div className="space-y-2 mb-8">
            <h2 className="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
              {needsSetup ? 'Initialize admin access' : 'Sign in to FinDash'}
            </h2>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
              {needsSetup
                ? 'Choose an initial administrator password (at least 8 characters) to unlock the workspace.'
                : 'Enter your workspace credentials to access the financial dashboard.'}
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-6 px-3.5 py-2.5 text-sm text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-md"
            >
              {error}
            </div>
          )}

          <form className="space-y-5" onSubmit={handleSubmit}>
            <div className="space-y-1.5">
              <label
                htmlFor="login-email"
                className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
              >
                Work email
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                className="block w-full h-11 px-3.5 text-sm text-zinc-950 dark:text-zinc-100 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-md placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-zinc-950 dark:focus:border-zinc-400 focus:ring-2 focus:ring-zinc-950/10 dark:focus:ring-white/10"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="login-password"
                className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
              >
                {needsSetup ? 'New admin password' : 'Password'}
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={needsSetup ? 'new-password' : 'current-password'}
                  required
                  minLength={needsSetup ? 8 : 6}
                  className="block w-full h-11 pl-3.5 pr-11 text-sm text-zinc-950 dark:text-zinc-100 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-md placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-zinc-950 dark:focus:border-zinc-400 focus:ring-2 focus:ring-zinc-950/10 dark:focus:ring-white/10"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={needsSetup ? 'Minimum 8 characters' : 'Enter your password'}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 px-3 flex items-center text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || checkingSetup}
              className="w-full h-11 inline-flex items-center justify-center gap-2 px-4 text-sm font-medium text-white dark:text-zinc-950 bg-zinc-950 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 dark:focus-visible:ring-zinc-300 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-950 disabled:opacity-50 whitespace-nowrap transition-colors cursor-pointer"
            >
              <span>
                {loading
                  ? 'Signing in...'
                  : needsSetup
                  ? 'Set password and continue'
                  : 'Sign in'}
              </span>
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>
        </div>

        <div className="text-xs text-zinc-400 dark:text-zinc-500 text-center lg:text-left">
          Protected by role-based access control
        </div>
      </section>
    </div>
  );
}
