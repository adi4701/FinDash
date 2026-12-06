import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { ArrowRight, Check, Minus, Menu, X, Pause, Play } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BrandMark } from '../components/layout/Sidebar';
import { DiscrepancyBadge } from '../components/DiscrepancyBadge';
import { ThemeToggle } from '../components/ThemeToggle';
import { LiveLedgerBackground } from '../components/landing/LiveLedgerBackground';
import { TiltCard3D } from '../components/landing/TiltCard3D';
import {
  RoleWorkflowsSection,
  ComparisonSection,
  PricingSection,
  FaqSection,
  WalkthroughCtaSection,
} from '../components/landing/LandingSections';

const NAV_LINKS = [
  { label: 'Capabilities', href: '#capabilities' },
  { label: 'Workflows', href: '#workflows' },
  { label: 'Audit engine', href: '#audit-engine' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'FAQ', href: '#faq' },
];

const MARQUEE_ITEMS = [
  'Role-Scoped RBAC',
  'Monthly Cashflow Rollups',
  'Gemini Smart Receipt Capture',
  'Automated Fraud & Outlier Detection',
  'Monthly Category Budget Caps',
  'Executive CFO Briefs',
  'Immutable Audit Trail',
  'Formula-Safe CSV Export',
];

const HERO_STAGES = [
  { id: 'audit', label: '01. Automated Audit', shortLabel: '01. Audit' },
  { id: 'capture', label: '02. Smart Capture', shortLabel: '02. Capture' },
  { id: 'brief', label: '03. Budgets & Brief', shortLabel: '03. Budgets' },
];

const DEMO_HIGH_FLAG = {
  _id: 'demo-high',
  patternType: 'outlier_amount',
  severity: 'high',
  riskScore: 94,
  status: 'open',
  title: 'Outlier Consulting outflow without PO',
};

const DEMO_MED_FLAG = {
  _id: 'demo-med',
  patternType: 'split_structuring',
  severity: 'medium',
  riskScore: 76,
  status: 'open',
  title: 'Expenses clustered below budget cap',
};

const DEMO_LOW_FLAG = {
  _id: 'demo-low',
  patternType: 'unusual_category',
  severity: 'low',
  riskScore: 42,
  status: 'open',
  title: 'First-time vendor category',
};

const FORENSIC_PATTERNS = [
  {
    name: 'Amount outlier',
    detail: 'Flags transactions far above category baselines or historical averages.',
  },
  {
    name: 'Duplicate suspect',
    detail: 'Detects repeated vendor charges with matching amounts in tight windows.',
  },
  {
    name: 'Split structuring',
    detail: 'Catches multiple smaller outflows designed to stay just below monthly caps.',
  },
  {
    name: 'Velocity spike',
    detail: 'Highlights sudden bursts of ledger entries or rapid edits and deletions.',
  },
  {
    name: 'Unusual category',
    detail: 'Surfaces atypical spend categories relative to prior operating periods.',
  },
  {
    name: 'Policy discrepancy',
    detail: 'Identifies high-value disbursements missing supporting invoice references.',
  },
];

const RBAC_MATRIX = [
  { feature: 'Cashflow overview & monthly trends', viewer: true, analyst: true, admin: true },
  { feature: 'Financial intelligence & CFO briefs', viewer: true, analyst: true, admin: true },
  { feature: 'Ledger search, filters & CSV export', viewer: false, analyst: true, admin: true },
  { feature: 'Automated audit trail & flag triage', viewer: false, analyst: true, admin: true },
  { feature: 'Smart Capture, records CRUD & budgets', viewer: false, analyst: false, admin: true },
  { feature: 'Team provisioning & role management', viewer: false, analyst: false, admin: true },
];

function HeroProductStage() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);

  useEffect(() => {
    if (!autoPlay) return undefined;
    const id = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % HERO_STAGES.length);
    }, 5200);
    return () => clearInterval(id);
  }, [autoPlay]);

  const activeStage = HERO_STAGES[activeIndex].id;

  return (
    <TiltCard3D className="relative" maxTilt={4.5} perspective={1200}>
      {/* Subtle 3D architectural shadow plane */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-3 rounded-xl border border-zinc-200/70 dark:border-zinc-800/80 bg-white/40 dark:bg-zinc-900/40"
        style={{ transform: 'translateZ(-24px)' }}
      />

      <div
        className="relative bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg shadow-lg overflow-hidden"
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* Top scanning sweep hairline */}
        <div className="h-0.5 w-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden relative" aria-hidden="true">
          <div className="h-full w-1/3 bg-zinc-950 dark:bg-zinc-100 animate-scan-bar" />
        </div>

        {/* Stage Switcher Bar */}
        <div className="px-3 sm:px-5 py-3 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2 bg-zinc-50/70 dark:bg-zinc-950/60">
          <div
            role="tablist"
            aria-label="FinDash live workflow preview"
            className="flex items-center gap-1 overflow-x-auto max-w-full"
          >
            {HERO_STAGES.map((stage, idx) => (
              <button
                key={stage.id}
                role="tab"
                type="button"
                aria-selected={activeIndex === idx}
                onClick={() => {
                  setActiveIndex(idx);
                  setAutoPlay(false);
                }}
                className={`px-2 sm:px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap shrink-0 ${
                  activeIndex === idx
                    ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 hover:bg-zinc-200/60 dark:hover:bg-zinc-800'
                }`}
              >
                <span className="sm:hidden">{stage.shortLabel}</span>
                <span className="hidden sm:inline">{stage.label}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setAutoPlay((prev) => !prev)}
            aria-label={autoPlay ? 'Pause workflow cycling' : 'Resume workflow cycling'}
            className="inline-flex items-center gap-1.5 px-2 py-1 text-xs text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 rounded whitespace-nowrap shrink-0"
          >
            {autoPlay ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span>{autoPlay ? 'Auto' : 'Paused'}</span>
          </button>
        </div>

        {/* Dynamic Interactive Stage Body */}
        <div className="p-5 sm:p-6 min-h-[372px] flex flex-col justify-between">
          <AnimatePresence mode="wait">
          {activeStage === 'audit' && (
            <motion.div
              key="stage-audit"
              initial={{ opacity: 0, y: 8, rotateX: 3 }}
              animate={{ opacity: 1, y: 0, rotateX: 0 }}
              exit={{ opacity: 0, y: -6, rotateX: -3 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-4"
            >
              <div className="flex items-baseline justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                    Ledger write triggers automated Gemini scan
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    Outliers are scored and badged inline without blocking transaction saves
                  </p>
                </div>
                <span className="text-xs font-medium text-red-700 dark:text-red-400 tabular-figure whitespace-nowrap">
                  1 open flag
                </span>
              </div>

              <div className="border border-zinc-200 dark:border-zinc-800 rounded-md overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-zinc-50 dark:bg-zinc-950/70 border-b border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400">
                      <th className="py-2 px-3 font-medium">Date</th>
                      <th className="py-2 px-3 font-medium">Category</th>
                      <th className="py-2 px-3 font-medium text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                    <tr className="bg-red-50/40 dark:bg-red-950/25">
                      <td className="py-2.5 px-3 text-zinc-500 dark:text-zinc-400 tabular-figure whitespace-nowrap">
                        Dec 04
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium text-zinc-950 dark:text-zinc-50">Consulting</span>
                          <DiscrepancyBadge flag={DEMO_HIGH_FLAG} compact />
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-medium text-zinc-950 dark:text-zinc-50 tabular-figure whitespace-nowrap">
                        -$18,500.00
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 text-zinc-500 dark:text-zinc-400 tabular-figure whitespace-nowrap">
                        Dec 03
                      </td>
                      <td className="py-2.5 px-3 font-medium text-zinc-800 dark:text-zinc-200">Groceries</td>
                      <td className="py-2.5 px-3 text-right text-zinc-800 dark:text-zinc-200 tabular-figure whitespace-nowrap">
                        -$450.00
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 text-zinc-500 dark:text-zinc-400 tabular-figure whitespace-nowrap">
                        Dec 02
                      </td>
                      <td className="py-2.5 px-3 font-medium text-zinc-800 dark:text-zinc-200">Rent</td>
                      <td className="py-2.5 px-3 text-right text-zinc-800 dark:text-zinc-200 tabular-figure whitespace-nowrap">
                        -$1,200.00
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 text-zinc-500 dark:text-zinc-400 tabular-figure whitespace-nowrap">
                        Dec 01
                      </td>
                      <td className="py-2.5 px-3 font-medium text-zinc-800 dark:text-zinc-200">Salary</td>
                      <td className="py-2.5 px-3 text-right font-medium text-emerald-700 dark:text-emerald-400 tabular-figure whitespace-nowrap">
                        +$5,000.00
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="p-3.5 bg-zinc-50 dark:bg-zinc-950/70 border border-zinc-200 dark:border-zinc-800 rounded-md space-y-1">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-semibold text-zinc-950 dark:text-zinc-50">
                    Forensic rationale · Amount outlier
                  </span>
                  <span className="tabular-figure font-semibold text-red-700 dark:text-red-400">Risk 94 / 100</span>
                </div>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  $18,500.00 Consulting outflow is 11.2x above prior monthly expenses ($1,650.00) and references an urgent wire without a purchase order.
                </p>
              </div>
            </motion.div>
          )}

          {activeStage === 'capture' && (
            <motion.div
              key="stage-capture"
              initial={{ opacity: 0, y: 8, rotateX: 3 }}
              animate={{ opacity: 1, y: 0, rotateX: 0 }}
              exit={{ opacity: 0, y: -6, rotateX: -3 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-4"
            >
              <div>
                <p className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                  Receipt & memo parsing with human-in-the-loop review
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Paste raw text or upload an invoice image to pre-fill structured ledger entries
                </p>
              </div>

              <div className="p-3.5 bg-zinc-50 dark:bg-zinc-950/70 border border-zinc-200 dark:border-zinc-800 rounded-md space-y-1.5">
                <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Unstructured input</p>
                <p className="text-xs font-mono text-zinc-800 dark:text-zinc-200">
                  &ldquo;Paid AWS $320.00 on Dec 14 for EC2 production hosting invoice #4821&rdquo;
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 border border-zinc-200 dark:border-zinc-800 rounded-md">
                  <p className="text-zinc-500 dark:text-zinc-400">Type</p>
                  <p className="font-medium text-zinc-950 dark:text-zinc-50 mt-0.5">Expense</p>
                </div>
                <div className="p-3 border border-zinc-200 dark:border-zinc-800 rounded-md">
                  <p className="text-zinc-500 dark:text-zinc-400">Amount (USD)</p>
                  <p className="font-semibold text-zinc-950 dark:text-zinc-50 tabular-figure mt-0.5">$320.00</p>
                </div>
                <div className="p-3 border border-zinc-200 dark:border-zinc-800 rounded-md">
                  <p className="text-zinc-500 dark:text-zinc-400">Category</p>
                  <p className="font-medium text-zinc-950 dark:text-zinc-50 mt-0.5">Cloud Hosting</p>
                </div>
                <div className="p-3 border border-zinc-200 dark:border-zinc-800 rounded-md">
                  <p className="text-zinc-500 dark:text-zinc-400">Date</p>
                  <p className="font-medium text-zinc-950 dark:text-zinc-50 tabular-figure mt-0.5">2026-12-14</p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-zinc-100 dark:border-zinc-800 text-xs">
                <span className="text-emerald-700 dark:text-emerald-400 font-medium">High confidence extraction</span>
                <span className="text-zinc-500 dark:text-zinc-400">Awaiting admin confirmation</span>
              </div>
            </motion.div>
          )}

          {activeStage === 'brief' && (
            <motion.div
              key="stage-brief"
              initial={{ opacity: 0, y: 8, rotateX: 3 }}
              animate={{ opacity: 1, y: 0, rotateX: 0 }}
              exit={{ opacity: 0, y: -6, rotateX: -3 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-4"
            >
              <div className="grid grid-cols-3 border border-zinc-200 dark:border-zinc-800 rounded-md divide-x divide-zinc-200 dark:divide-zinc-800">
                <div className="p-2 sm:p-3">
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Monthly burn</p>
                  <p className="text-xs sm:text-base font-semibold text-zinc-950 dark:text-zinc-50 tabular-figure mt-0.5 whitespace-nowrap">
                    $1,650.00
                  </p>
                </div>
                <div className="p-2 sm:p-3">
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Operating margin</p>
                  <p className="text-xs sm:text-base font-semibold text-emerald-700 dark:text-emerald-400 tabular-figure mt-0.5 whitespace-nowrap">
                    71.1%
                  </p>
                </div>
                <div className="p-2 sm:p-3">
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Tracked budgets</p>
                  <p className="text-xs sm:text-base font-semibold text-zinc-950 dark:text-zinc-50 tabular-figure mt-0.5 whitespace-nowrap">
                    3 caps
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {[
                  { name: 'Groceries', spent: '$450', cap: '$500', pct: 90, status: 'Near limit', bar: 'bg-amber-600 dark:bg-amber-500', text: 'text-amber-700 dark:text-amber-400' },
                  { name: 'Rent', spent: '$1,200', cap: '$1,500', pct: 80, status: 'Near limit', bar: 'bg-amber-600 dark:bg-amber-500', text: 'text-amber-700 dark:text-amber-400' },
                  { name: 'Cloud Hosting', spent: '$128', cap: '$400', pct: 32, status: 'On track', bar: 'bg-emerald-600 dark:bg-emerald-500', text: 'text-emerald-700 dark:text-emerald-400' },
                ].map((b) => (
                  <div key={b.name} className="space-y-1">
                    <div className="flex items-baseline justify-between text-xs">
                      <div className="flex items-baseline gap-2">
                        <span className="font-medium text-zinc-950 dark:text-zinc-50">{b.name}</span>
                        <span className={`font-medium ${b.text}`}>{b.status}</span>
                      </div>
                      <span className="text-zinc-600 dark:text-zinc-400 tabular-figure">
                        {b.spent} / {b.cap} ({b.pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${b.bar}`} style={{ width: `${b.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-3.5 bg-zinc-50 dark:bg-zinc-950/70 border border-zinc-200 dark:border-zinc-800 rounded-md space-y-1">
                <p className="text-xs font-semibold text-zinc-950 dark:text-zinc-50">
                  Executive CFO Brief · Grounded strictly in ledger totals
                </p>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  Operating margin remains strong at 71.1%, but Rent accounts for 72.7% of recorded outflows and Groceries has $50.00 remaining before hitting its monthly cap.
                </p>
              </div>
            </motion.div>
          )}
          </AnimatePresence>
        </div>
      </div>
    </TiltCard3D>
  );
}

export default function Landing() {
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const workspaceHref = user ? '/dashboard' : '/login';
  const primaryCtaLabel = user ? 'Open workspace' : 'Sign in';

  // Dynamic canonical URL and og:url sync for SEO
  useEffect(() => {
    const canonicalUrl = `${window.location.origin}${window.location.pathname}`;
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', canonicalUrl);

    let ogUrl = document.querySelector('meta[property="og:url"]');
    if (!ogUrl) {
      ogUrl = document.createElement('meta');
      ogUrl.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrl);
    }
    ogUrl.setAttribute('content', canonicalUrl);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen bg-[#FAFAFB] dark:bg-[#09090B] text-zinc-950 dark:text-zinc-50 flex flex-col">
      {/* Proper 3-Zone Header (Top Bar Contract) */}
      <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-zinc-950/90 backdrop-blur-sm border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-[1200px] mx-auto h-full px-4 sm:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <Link to="/" className="whitespace-nowrap shrink-0">
            <BrandMark />
          </Link>

          {/* Zone 2: 5 Clean Single-Line Nav Links */}
          <nav aria-label="Primary" className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-600 dark:text-zinc-400">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="hover:text-zinc-950 dark:hover:text-zinc-50 whitespace-nowrap shrink-0"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Zone 3: Theme Toggle + Single Primary Action (+ mobile menu toggle) */}
          <div className="flex items-center gap-2.5 shrink-0">
            <ThemeToggle />

            <Link
              to={workspaceHref}
              className="inline-flex items-center justify-center h-9 px-4 text-xs font-medium text-white dark:text-zinc-950 bg-zinc-950 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white rounded-md whitespace-nowrap shrink-0"
            >
              {primaryCtaLabel}
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden p-2 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-50 rounded-md"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Clean Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800 px-4 py-4 space-y-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2.5 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-zinc-50 hover:bg-zinc-50 dark:hover:bg-zinc-900 rounded-md"
              >
                {link.label}
              </a>
            ))}
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* Hero Section with Live Architectural Ledger Background */}
        <section className="relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-65 sm:opacity-100"
            style={{
              maskImage: 'linear-gradient(to bottom, black 72%, transparent 100%)',
              WebkitMaskImage: 'linear-gradient(to bottom, black 72%, transparent 100%)',
            }}
          >
            <LiveLedgerBackground />
          </div>

          <div className="relative z-10 max-w-[1200px] mx-auto px-4 sm:px-8 pt-14 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-5 space-y-7">
              <div className="space-y-4">
                <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Financial Operations · Automated Gemini Auditing
                </p>
                <h1 className="text-[clamp(2.25rem,4.1vw,3.4rem)] font-semibold tracking-tight leading-[1.07] text-zinc-950 dark:text-zinc-50">
                  Financial control that audits every transaction as it lands.
                </h1>
                <p className="text-base text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-lg">
                  FinDash brings role-scoped cashflow analytics, monthly category budgets, Gemini receipt capture, and automated fraud &amp; outlier auditing into a single structured ledger.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-5">
                <Link
                  to={workspaceHref}
                  className="inline-flex items-center justify-center gap-2 h-11 px-5 text-sm font-medium text-white dark:text-zinc-950 bg-zinc-950 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white rounded-md whitespace-nowrap"
                >
                  <span>{user ? 'Go to dashboard' : 'Launch workspace'}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="#how-it-works"
                  className="text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-zinc-50 underline underline-offset-4 whitespace-nowrap"
                >
                  See how it works
                </a>
              </div>

              <div className="pt-6 border-t border-zinc-200 dark:border-zinc-800 grid grid-cols-3 gap-3 sm:gap-6">
                <div>
                  <p className="text-sm sm:text-lg font-semibold text-zinc-950 dark:text-zinc-50 tabular-figure whitespace-nowrap">3 Roles</p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">Viewer, Analyst, Admin</p>
                </div>
                <div>
                  <p className="text-sm sm:text-lg font-semibold text-zinc-950 dark:text-zinc-50 tabular-figure whitespace-nowrap">6 Patterns</p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">Automated risk checks</p>
                </div>
                <div>
                  <p className="text-sm sm:text-lg font-semibold text-zinc-950 dark:text-zinc-50 tabular-figure whitespace-nowrap">100%</p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">Logged mutations</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <HeroProductStage />
            </div>
          </div>
          </div>
        </section>

        {/* Continuous Running Capabilities Strip */}
        <section
          aria-label="FinDash core modules"
          className="border-y border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 py-4 overflow-hidden"
        >
          <div className="animate-marquee items-center">
            {[0, 1].map((dup) => (
              <div key={dup} className="flex items-center shrink-0" aria-hidden={dup === 1}>
                {MARQUEE_ITEMS.map((item) => (
                  <span
                    key={`${dup}-${item}`}
                    className="inline-flex items-center text-xs font-medium text-zinc-600 dark:text-zinc-400 whitespace-nowrap"
                  >
                    <span className="px-6">{item}</span>
                    <span className="text-zinc-300 dark:text-zinc-700" aria-hidden="true">·</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </section>

        {/* Mid-Section 1: Asymmetric Bento Capabilities Grid */}
        <section id="capabilities" className="max-w-[1200px] mx-auto px-4 sm:px-8 py-20 lg:py-24 space-y-12">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Capabilities</p>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
              Built for real financial operations, not vanity dashboards.
            </h2>
            <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Every module in FinDash pairs deterministic server-side accounting logic with structured Gemini intelligence where unstructured inputs or pattern analysis actually add leverage.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* 01. Automated Gemini Fraud & Outlier Audit */}
            <article className="lg:col-span-7 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-7 flex flex-col justify-between space-y-6">
              <div className="space-y-2.5">
                <h3 className="text-lg font-semibold text-zinc-950 dark:text-zinc-50">
                  01. Automated Gemini Fraud &amp; Outlier Audit
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  Every create, update, or delete on the ledger triggers a debounced background Gemini scan over transactions, budgets, and recent audit events. Discrepancies surface inline with custom compliance badges and preserve human triage state across re-scans.
                </p>
              </div>

              <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center gap-2.5">
                <DiscrepancyBadge flag={DEMO_HIGH_FLAG} />
                <DiscrepancyBadge flag={DEMO_MED_FLAG} />
                <DiscrepancyBadge flag={DEMO_LOW_FLAG} />
              </div>
            </article>

            {/* 02. AI Smart Capture */}
            <article className="lg:col-span-5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-7 flex flex-col justify-between space-y-6">
              <div className="space-y-2.5">
                <h3 className="text-lg font-semibold text-zinc-950 dark:text-zinc-50">
                  02. Human-in-the-Loop Smart Capture
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  Paste an email line item or attach a PNG, JPG, or WebP receipt. Gemini extracts amount, type, category, date, and memo into the form with a confidence score so Admins verify every number before saving.
                </p>
              </div>

              <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                <span>Text &amp; multimodal receipt parsing</span>
                <span className="tabular-figure text-zinc-900 dark:text-zinc-100 font-medium">Schema-enforced</span>
              </div>
            </article>

            {/* 03. Monthly Category Budgets & Anomaly Radar */}
            <article className="lg:col-span-5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-7 flex flex-col justify-between space-y-6">
              <div className="space-y-2.5">
                <h3 className="text-lg font-semibold text-zinc-950 dark:text-zinc-50">
                  03. Monthly Budgets &amp; CFO Briefs
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  Track monthly spend against category caps with instant on-track, near-limit, and exceeded signals. Generate on-demand executive briefs strictly grounded in computed ledger metrics.
                </p>
              </div>

              <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                <span>Zero-latency deterministic math</span>
                <span className="tabular-figure text-emerald-700 dark:text-emerald-400 font-medium">Margin &amp; burn rate</span>
              </div>
            </article>

            {/* 04. Immutable Audit Trail & Formula-Safe CSV Export */}
            <article className="lg:col-span-7 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-7 flex flex-col justify-between space-y-6">
              <div className="space-y-2.5">
                <h3 className="text-lg font-semibold text-zinc-950 dark:text-zinc-50">
                  04. Immutable Audit Trail &amp; Formula-Safe CSV Export
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  Every ledger mutation, budget cap update, team role change, AI run, and CSV download writes an append-only audit record with actor identity. Exported spreadsheets strictly neutralize leading formula characters to block CSV injection.
                </p>
              </div>

              <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                <span className="font-mono text-zinc-700 dark:text-zinc-300">record.created · budget.saved · audit.flag_triaged</span>
                <span className="tabular-figure text-zinc-900 dark:text-zinc-100 font-medium">RFC-4180 compliant</span>
              </div>
            </article>
          </div>
        </section>

        {/* Role Workflows Interactive Switcher + 3D Inspection Card */}
        <RoleWorkflowsSection />

        {/* Mid-Section 2: Obsidian Pipeline & Forensic Audit Engine */}
        <section id="how-it-works" className="bg-[#09090B] text-white py-20 lg:py-24">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-8 space-y-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
              <div className="lg:col-span-7 space-y-3">
                <p className="text-xs font-medium text-zinc-400">How it works</p>
                <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
                  Three stages from raw transaction to audited decision.
                </h2>
              </div>
              <p className="lg:col-span-5 text-sm text-zinc-400 leading-relaxed">
                Non-blocking server workflows keep ledger entry instantaneous while continuous forensic evaluation runs in the background.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 border-t border-zinc-800 divide-y md:divide-y-0 md:divide-x divide-zinc-800">
              <div className="pt-8 md:pr-8 pb-6 md:pb-0 space-y-2.5">
                <p className="text-xs font-mono text-zinc-400">01</p>
                <h3 className="text-base font-semibold text-white">Capture &amp; validate</h3>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Admins log entries manually or extract structured fields from notes and receipts via Gemini Smart Capture. Zod enforces strict schema validation on every request.
                </p>
              </div>

              <div className="pt-8 md:px-8 pb-6 md:pb-0 space-y-2.5">
                <p className="text-xs font-mono text-zinc-400">02</p>
                <h3 className="text-base font-semibold text-white">Audit automatically</h3>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Ledger writes queue a debounced Gemini forensic sweep across transactions, budgets, and recent logs while deterministic rules immediately recalculate burn and variance.
                </p>
              </div>

              <div className="pt-8 md:pl-8 space-y-2.5">
                <p className="text-xs font-mono text-zinc-400">03</p>
                <h3 className="text-base font-semibold text-white">Triage &amp; export</h3>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Inspect flagged rows via custom discrepancy badges, acknowledge or dismiss findings into the immutable audit log, and export clean CSV snapshots for external reporting.
                </p>
              </div>
            </div>

            {/* Forensic Patterns Catalog */}
            <div id="audit-engine" className="pt-12 border-t border-zinc-800 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                <h3 className="text-lg font-semibold text-white">
                  Six forensic discrepancy patterns monitored by the audit engine
                </h3>
                <span className="text-xs text-zinc-400">
                  Scored 1–100 with severity tiers and recommended actions
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {FORENSIC_PATTERNS.map((pattern) => (
                  <div
                    key={pattern.name}
                    className="p-5 border border-zinc-800 rounded-md bg-zinc-950/60 space-y-1.5"
                  >
                    <p className="text-sm font-medium text-zinc-100">{pattern.name}</p>
                    <p className="text-xs text-zinc-400 leading-relaxed">{pattern.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Manual Spreadsheets vs. FinDash Comparison */}
        <ComparisonSection />

        {/* Mid-Section 3: RBAC Matrix & Security Architecture */}
        <section id="security" className="bg-white dark:bg-zinc-900/50 border-b border-zinc-200 dark:border-zinc-800 py-20 lg:py-24">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-8 space-y-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-5 space-y-6">
                <div className="space-y-3">
                  <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Security &amp; governance</p>
                  <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                    Strict role boundaries enforced at every API route.
                  </h2>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    Permissions are never trusted to the browser alone. Every Express endpoint verifies JWT identity, active account status, and role membership before touching ledger or audit data.
                  </p>
                </div>

                <div className="space-y-4 pt-2 border-t border-zinc-200 dark:border-zinc-800 text-sm">
                  <div>
                    <p className="font-medium text-zinc-950 dark:text-zinc-50">Server-only AI execution</p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                      All Gemini SDK calls run exclusively on the backend with structured JSON schemas and transparent error reporting.
                    </p>
                  </div>
                  <div>
                    <p className="font-medium text-zinc-950 dark:text-zinc-50">In-memory session tokens</p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                      Bearer tokens remain in JavaScript memory rather than browser localStorage to reduce XSS token theft surface.
                    </p>
                  </div>
                  <div>
                    <p className="font-medium text-zinc-950 dark:text-zinc-50">One-time admin bootstrap</p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                      Workspaces initialize safely with an explicit first-run passcode flow or server-managed environment secrets.
                    </p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 border border-zinc-200 dark:border-zinc-800 rounded-lg overflow-hidden bg-white dark:bg-zinc-900">
                <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60">
                  <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">Role permission matrix</h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    Server-enforced RBAC boundaries across workspace views and endpoints
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                        <th className="py-3 px-6">Capability</th>
                        <th className="py-3 px-4 text-center">Viewer</th>
                        <th className="py-3 px-4 text-center">Analyst</th>
                        <th className="py-3 px-4 text-center">Admin</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                      {RBAC_MATRIX.map((row) => (
                        <tr key={row.feature} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-800/40">
                          <td className="py-3.5 px-6 text-xs sm:text-sm text-zinc-800 dark:text-zinc-200 font-medium">
                            {row.feature}
                          </td>
                          {(['viewer', 'analyst', 'admin']).map((roleKey) => (
                            <td key={roleKey} className="py-3.5 px-4 text-center">
                              {row[roleKey] ? (
                                <Check
                                  aria-label="Included"
                                  className="w-4 h-4 text-emerald-700 dark:text-emerald-400 mx-auto"
                                />
                              ) : (
                                <Minus
                                  aria-label="Not included"
                                  className="w-4 h-4 text-zinc-300 dark:text-zinc-700 mx-auto"
                                />
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Editions & Pricing with Billing Toggle */}
        <PricingSection workspaceHref={workspaceHref} />

        {/* Searchable Interactive FAQ Section (Synced with FAQPage JSON-LD) */}
        <FaqSection />

        {/* Bottom Conversion & Architecture Walkthrough Section */}
        <WalkthroughCtaSection workspaceHref={workspaceHref} isSignedIn={Boolean(user)} />
      </main>

      {/* Quiet Structured Footer */}
      <footer className="bg-white dark:bg-zinc-950 border-t border-zinc-200 dark:border-zinc-800">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-8 py-12 space-y-10">
          <div className="grid grid-cols-2 md:grid-cols-12 gap-8">
            <div className="col-span-2 md:col-span-5 space-y-3">
              <BrandMark />
              <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed max-w-xs">
                Role-scoped financial operations platform with monthly category budgets, Gemini receipt parsing, and automated transaction auditing.
              </p>
            </div>

            <div className="md:col-span-2 space-y-3">
              <p className="text-xs font-semibold text-zinc-950 dark:text-zinc-50">Product</p>
              <ul className="space-y-2 text-xs text-zinc-500 dark:text-zinc-400">
                <li>
                  <a href="#capabilities" className="hover:text-zinc-950 dark:hover:text-zinc-50">Capabilities</a>
                </li>
                <li>
                  <a href="#workflows" className="hover:text-zinc-950 dark:hover:text-zinc-50">Workflows</a>
                </li>
                <li>
                  <a href="#audit-engine" className="hover:text-zinc-950 dark:hover:text-zinc-50">Audit engine</a>
                </li>
                <li>
                  <a href="#pricing" className="hover:text-zinc-950 dark:hover:text-zinc-50">Pricing</a>
                </li>
                <li>
                  <a href="#faq" className="hover:text-zinc-950 dark:hover:text-zinc-50">FAQ</a>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-3">
              <p className="text-xs font-semibold text-zinc-950 dark:text-zinc-50">Workspace</p>
              <ul className="space-y-2 text-xs text-zinc-500 dark:text-zinc-400">
                <li>
                  <Link to="/dashboard" className="hover:text-zinc-950 dark:hover:text-zinc-50">Cashflow Overview</Link>
                </li>
                <li>
                  <Link to="/records" className="hover:text-zinc-950 dark:hover:text-zinc-50">Financial Records</Link>
                </li>
                <li>
                  <Link to="/insights" className="hover:text-zinc-950 dark:hover:text-zinc-50">Financial Intelligence</Link>
                </li>
                <li>
                  <Link to="/audit" className="hover:text-zinc-950 dark:hover:text-zinc-50">Audit Trail</Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-2 space-y-3">
              <p className="text-xs font-semibold text-zinc-950 dark:text-zinc-50">Access</p>
              <ul className="space-y-2 text-xs text-zinc-500 dark:text-zinc-400">
                <li>
                  <Link to="/login" className="hover:text-zinc-950 dark:hover:text-zinc-50">Sign in</Link>
                </li>
                <li>
                  <Link to="/users" className="hover:text-zinc-950 dark:hover:text-zinc-50">Team &amp; RBAC</Link>
                </li>
                <li>
                  <a href="#security" className="hover:text-zinc-950 dark:hover:text-zinc-50">Security &amp; RBAC</a>
                </li>
                <li>
                  <a href="#walkthrough" className="hover:text-zinc-950 dark:hover:text-zinc-50">Walkthrough</a>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 border-t border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-zinc-400 dark:text-zinc-500">
            <span>&copy; {new Date().getFullYear()} FinDash. Structured Financial Operations.</span>
            <span>Express · React · Tailwind · Gemini Structured Auditing</span>
          </div>
        </div>
      </footer>
    </div>
    </MotionConfig>
  );
}
