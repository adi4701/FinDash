import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Check, ChevronDown, Minus, Search } from 'lucide-react';
import { TiltCard3D } from './TiltCard3D';
import { formatPlanPrice, validateWorkEmail, filterFaqItems } from '../../utils/landing';

const ROLE_WORKFLOWS = [
  {
    id: 'executives',
    tab: 'CFO & Leadership',
    roleLabel: 'Viewer & Executive Scope',
    route: '/dashboard · /insights',
    headline: 'Board-ready cashflow clarity without waiting on manual close spreadsheets.',
    summary:
      'Review monthly cashflow trends, operating margin, category burn caps, and grounded Gemini CFO briefs in real time with strict read-only safeguards.',
    outcomes: [
      'Live net cashflow, savings margin, and 6-month trend comparisons',
      'On-demand executive CFO brief citing exact ledger totals and top drivers',
      'Instant budget utilization alerts (on track, near limit, exceeded)',
    ],
    snapshotTitle: 'Executive Cashflow Snapshot',
    snapshotRows: [
      { label: 'Net Operating Cashflow', value: '+$3,350.00', tone: 'text-emerald-700 dark:text-emerald-400' },
      { label: 'Operating Margin', value: '67.0%', tone: 'text-zinc-950 dark:text-zinc-50' },
      { label: 'Budget Caps Exceeded', value: '0 of 4', tone: 'text-zinc-950 dark:text-zinc-50' },
      { label: 'Open High-Risk Flags', value: '1 pending review', tone: 'text-red-700 dark:text-red-400' },
    ],
  },
  {
    id: 'analysts',
    tab: 'Finance Analysts',
    roleLabel: 'Analyst Scope',
    route: '/records · /audit · /insights',
    headline: 'Investigate flagged outliers and export clean reconciliations in seconds.',
    summary:
      'Filter thousands of ledger rows by category, date range, or amount, triage automated Gemini discrepancy badges, and download formula-safe CSV packages.',
    outcomes: [
      'Inline custom DiscrepancyBadge with forensic rationale and risk score',
      'One-click Acknowledge or Dismiss triage persisted across future scans',
      'RFC-4180 formula-safe CSV exports neutralized against spreadsheet injection',
    ],
    snapshotTitle: 'Analyst Forensic Queue',
    snapshotRows: [
      { label: 'Automated Scan Scope', value: 'Ledger + Budgets + Audit', tone: 'text-zinc-950 dark:text-zinc-50' },
      { label: 'Active Pattern Rules', value: '6 forensic categories', tone: 'text-zinc-950 dark:text-zinc-50' },
      { label: 'Triage Persistence', value: 'Deterministic fingerprint', tone: 'text-emerald-700 dark:text-emerald-400' },
      { label: 'CSV Export Security', value: 'Formula-prefix escaped', tone: 'text-zinc-950 dark:text-zinc-50' },
    ],
  },
  {
    id: 'admins',
    tab: 'Operations Admins',
    roleLabel: 'Admin Scope',
    route: '/records · /users · /audit',
    headline: 'Capture receipts faster while enforcing least-privilege team governance.',
    summary:
      'Pre-fill expense entries from text memos or invoice photos with Gemini Smart Capture, manage monthly category caps, and provision team roles safely.',
    outcomes: [
      'Human-in-the-loop Smart Capture supporting PNG, JPG, WebP, and raw notes',
      'Full team role provisioning with active/inactive account controls',
      'Every write, budget edit, and role change recorded in the immutable audit log',
    ],
    snapshotTitle: 'Admin Governance Controls',
    snapshotRows: [
      { label: 'Smart Capture Review', value: 'Human confirmation required', tone: 'text-emerald-700 dark:text-emerald-400' },
      { label: 'Validation Layer', value: 'Strict Zod schema checks', tone: 'text-zinc-950 dark:text-zinc-50' },
      { label: 'Session Token Storage', value: 'In-memory Bearer JWT', tone: 'text-zinc-950 dark:text-zinc-50' },
      { label: 'Audit Coverage', value: '100% of write routes', tone: 'text-zinc-950 dark:text-zinc-50' },
    ],
  },
];

const COMPARISON_ROWS = [
  {
    dimension: 'Outlier & fraud detection',
    spreadsheets: 'Manual monthly spot-checks after close',
    findash: 'Automated debounced Gemini scan on every ledger write',
  },
  {
    dimension: 'Receipt & memo entry',
    spreadsheets: 'Hand-keyed rows prone to typos and missed dates',
    findash: 'Multimodal Smart Capture pre-fills structured fields for confirmation',
  },
  {
    dimension: 'Access governance',
    spreadsheets: 'Shared files where any editor can overwrite history',
    findash: 'Server-enforced Viewer, Analyst, and Admin RBAC on every API route',
  },
  {
    dimension: 'Auditability',
    spreadsheets: 'Weak version history with no structured actor metadata',
    findash: 'Append-only audit trail for records, budgets, AI scans, and exports',
  },
  {
    dimension: 'Spreadsheet exports',
    spreadsheets: 'Unescaped cells vulnerable to CSV formula injection',
    findash: 'RFC-4180 exports neutralizing leading =, +, -, and @ formulas',
  },
];

const PRICING_TIERS = [
  {
    id: 'core',
    name: 'Core Workspace',
    tagline: 'For finance teams evaluating FinDash or running a focused single ledger.',
    monthlyUsd: 0,
    featured: false,
    ctaLabel: 'Launch workspace',
    features: [
      'Up to 3 RBAC roles (Viewer, Analyst, Admin)',
      'Cashflow overview & monthly trend analytics',
      'Monthly category budget caps & variance tracking',
      'Immutable audit trail & formula-safe CSV export',
      'In-memory instant mode or self-hosted MongoDB',
    ],
  },
  {
    id: 'growth',
    name: 'Growth Operations',
    tagline: 'For scaling operators needing continuous automated Gemini forensic auditing.',
    monthlyUsd: 49,
    featured: true,
    ctaLabel: 'Start with Growth',
    features: [
      'Everything in Core Workspace',
      'Automated Gemini fraud & outlier auditing on writes',
      'Custom DiscrepancyBadge triage & persistent fingerprints',
      'Multimodal Gemini Smart Capture (text & receipt images)',
      'On-demand grounded executive CFO briefs',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise Dedicated',
    tagline: 'For multi-entity finance orgs with strict deployment and retention mandates.',
    monthlyUsd: null,
    featured: false,
    ctaLabel: 'Request walkthrough',
    features: [
      'Dedicated MongoDB cluster & custom retention windows',
      'Environment-isolated Gemini API key governance',
      'Custom audit alert thresholds & policy rules',
      'One-time admin bootstrap & SSO-ready auth architecture',
      'Dedicated engineering onboarding & SLA',
    ],
  },
];

export const FAQ_ITEMS = [
  {
    id: 'faq-audit',
    topic: 'Automated Auditing',
    question: 'How does FinDash automated Gemini auditing work without slowing down ledger saves?',
    answer:
      'Every transaction create, update, or delete writes immediately to the ledger and queues a debounced background Gemini forensic scan across transactions, budgets, and recent audit logs. Discrepancy badges appear once scoring completes without blocking user writes.',
  },
  {
    id: 'faq-capture',
    topic: 'Smart Capture',
    question: 'Does AI Smart Capture modify my financial records automatically?',
    answer:
      'No. Smart Capture extracts amount, type, category, date, and memo from pasted text or receipt images into the entry form with a confidence score so an Admin always reviews and confirms before anything is saved.',
  },
  {
    id: 'faq-rbac',
    topic: 'Security & RBAC',
    question: 'How are Viewer, Analyst, and Admin permissions enforced?',
    answer:
      'Every Express API route validates the signed JWT token, active account status, and role membership on the server before reading or mutating records, budgets, team users, or audit logs.',
  },
  {
    id: 'faq-csv',
    topic: 'Exports',
    question: 'What makes FinDash CSV exports safe for Excel and Google Sheets?',
    answer:
      'FinDash generates RFC-4180 compliant exports and neutralizes leading formula characters (=, +, -, @, tab, carriage return) to prevent spreadsheet CSV formula injection.',
  },
  {
    id: 'faq-triage',
    topic: 'Automated Auditing',
    question: 'What happens to dismissed or acknowledged audit flags when a new scan runs?',
    answer:
      'FinDash tracks deterministic fingerprints for each finding so human triage decisions (acknowledged or dismissed) are preserved across subsequent automated or manual scans and recorded in the immutable audit log.',
  },
  {
    id: 'faq-storage',
    topic: 'Deployment',
    question: 'Can FinDash run locally or without a hosted MongoDB cluster?',
    answer:
      'Yes. FinDash connects to MongoDB when configured and seamlessly falls back to an in-memory store with the exact same API contracts and RBAC enforcement for instant evaluation and testing.',
  },
];

export function RoleWorkflowsSection() {
  const [activeId, setActiveId] = useState(ROLE_WORKFLOWS[0].id);
  const active = ROLE_WORKFLOWS.find((w) => w.id === activeId) || ROLE_WORKFLOWS[0];

  return (
    <section id="workflows" className="max-w-[1200px] mx-auto px-4 sm:px-8 py-20 lg:py-24 space-y-10">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Built for every finance role</p>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
            One ledger, tailored views for leadership, analysts, and admins.
          </h2>
        </div>

        {/* Interactive Role Switcher */}
        <div
          role="tablist"
          aria-label="FinDash role workflows"
          className="inline-flex items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md self-start lg:self-auto overflow-x-auto max-w-full"
        >
          {ROLE_WORKFLOWS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={activeId === item.id}
              onClick={() => setActiveId(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 ${
                activeId === item.id
                  ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950 shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100'
              }`}
            >
              {item.tab}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={active.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch"
        >
          <div className="lg:col-span-6 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-7 sm:p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                <span className="font-medium text-zinc-800 dark:text-zinc-200">{active.roleLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{active.route}</span>
              </div>
              <h3 className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                {active.headline}
              </h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">{active.summary}</p>
            </div>

            <ul className="space-y-2.5 pt-4 border-t border-zinc-100 dark:border-zinc-800 text-sm text-zinc-700 dark:text-zinc-300">
              {active.outcomes.map((line) => (
                <li key={line} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <TiltCard3D className="lg:col-span-6" maxTilt={4}>
            <div className="h-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-7 sm:p-8 flex flex-col justify-between space-y-6">
              <div className="flex items-baseline justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-4">
                <div>
                  <p className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">{active.snapshotTitle}</p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    Real workspace safeguards enforced for {active.tab.toLowerCase()}
                  </p>
                </div>
                <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
                  {active.roleLabel.split(' ')[0]}
                </span>
              </div>

              <dl
                className="divide-y divide-zinc-100 dark:divide-zinc-800"
                style={{ transform: 'translateZ(18px)' }}
              >
                {active.snapshotRows.map((row) => (
                  <div key={row.label} className="py-3.5 flex items-baseline justify-between gap-4">
                    <dt className="text-xs text-zinc-500 dark:text-zinc-400">{row.label}</dt>
                    <dd className={`text-sm font-medium tabular-figure text-right ${row.tone}`}>
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>

              <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                <span>Interactive 3D inspection view</span>
                <span className="font-mono text-zinc-700 dark:text-zinc-300">Active route guard</span>
              </div>
            </div>
          </TiltCard3D>
        </motion.div>
      </AnimatePresence>
    </section>
  );
}

export function ComparisonSection() {
  return (
    <section className="bg-white dark:bg-zinc-900/50 border-y border-zinc-200 dark:border-zinc-800 py-20 lg:py-24">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8 space-y-10">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Why teams switch</p>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
            Replace fragile spreadsheet closes with continuous ledger controls.
          </h2>
          <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
            A direct architectural comparison between ad-hoc spreadsheets and FinDash&apos;s server-validated financial workspace.
          </p>
        </div>

        <div className="border border-zinc-200 dark:border-zinc-800 rounded-lg overflow-hidden bg-white dark:bg-zinc-900">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-zinc-50 dark:bg-zinc-950/60 border-b border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  <th className="py-3.5 px-6 w-[24%]">Workflow area</th>
                  <th className="py-3.5 px-6 w-[38%]">Manual spreadsheets</th>
                  <th className="py-3.5 px-6 w-[38%] text-zinc-950 dark:text-zinc-50">FinDash ledger</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.dimension} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-800/40">
                    <td className="py-4 px-6 font-medium text-zinc-950 dark:text-zinc-100 align-top">
                      {row.dimension}
                    </td>
                    <td className="py-4 px-6 text-zinc-500 dark:text-zinc-400 align-top">
                      <div className="flex items-start gap-2">
                        <Minus className="w-4 h-4 text-zinc-300 dark:text-zinc-700 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{row.spreadsheets}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-zinc-900 dark:text-zinc-100 font-medium align-top">
                      <div className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{row.findash}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}

export function PricingSection({ workspaceHref }) {
  const [billingCycle, setBillingCycle] = useState('annual');

  return (
    <section id="pricing" className="max-w-[1200px] mx-auto px-4 sm:px-8 py-20 lg:py-24 space-y-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Editions &amp; deployment</p>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
            Transparent tiers built for finance teams at every stage.
          </h2>
          <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
            Start immediately in the Core Workspace at zero cost, or scale to continuous Gemini forensic auditing and dedicated infrastructure.
          </p>
        </div>

        {/* Billing Cycle Segmented Control */}
        <div
          role="group"
          aria-label="Billing cycle"
          className="inline-flex items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md self-start md:self-auto"
        >
          <button
            type="button"
            onClick={() => setBillingCycle('monthly')}
            aria-pressed={billingCycle === 'monthly'}
            className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap ${
              billingCycle === 'monthly'
                ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100'
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setBillingCycle('annual')}
            aria-pressed={billingCycle === 'annual'}
            className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap ${
              billingCycle === 'annual'
                ? 'bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100'
            }`}
          >
            Annual · Save 20%
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        {PRICING_TIERS.map((tier) => {
          const price = formatPlanPrice(tier.monthlyUsd, billingCycle);
          const isEnterprise = tier.id === 'enterprise';
          return (
            <TiltCard3D key={tier.id} maxTilt={3.5} className="h-full">
              <article
                className={`h-full rounded-lg p-7 flex flex-col justify-between space-y-8 border ${
                  tier.featured
                    ? 'bg-[#09090B] dark:bg-zinc-900 text-white border-zinc-800 dark:border-zinc-600'
                    : 'bg-white dark:bg-zinc-900/70 text-zinc-950 dark:text-zinc-50 border-zinc-200 dark:border-zinc-800'
                }`}
              >
                <div className="space-y-6">
                  <div className="space-y-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-lg font-semibold">{tier.name}</h3>
                      {tier.featured && (
                        <span className="text-xs font-medium text-emerald-400 whitespace-nowrap">
                          Most popular
                        </span>
                      )}
                    </div>
                    <p
                      className={`text-xs leading-relaxed ${
                        tier.featured ? 'text-zinc-400' : 'text-zinc-500 dark:text-zinc-400'
                      }`}
                    >
                      {tier.tagline}
                    </p>
                  </div>

                  <div
                    className={`pb-6 border-b ${
                      tier.featured ? 'border-zinc-800 dark:border-zinc-700' : 'border-zinc-100 dark:border-zinc-800'
                    }`}
                  >
                    <p className="text-3xl font-semibold tracking-tight tabular-figure">
                      {price.amount}
                    </p>
                    <p
                      className={`text-xs mt-1 ${
                        tier.featured ? 'text-zinc-400' : 'text-zinc-500 dark:text-zinc-400'
                      }`}
                    >
                      {price.cadence}
                    </p>
                  </div>

                  <ul className="space-y-3 text-sm">
                    {tier.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <Check
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            tier.featured ? 'text-emerald-400' : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                          aria-hidden="true"
                        />
                        <span className={tier.featured ? 'text-zinc-200' : 'text-zinc-700 dark:text-zinc-300'}>
                          {feat}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                {isEnterprise ? (
                  <a
                    href="#walkthrough"
                    className="inline-flex items-center justify-center gap-2 h-10 px-4 text-xs font-medium rounded-md border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800 whitespace-nowrap"
                  >
                    <span>{tier.ctaLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                ) : (
                  <Link
                    to={workspaceHref}
                    className={`inline-flex items-center justify-center gap-2 h-10 px-4 text-xs font-medium rounded-md whitespace-nowrap ${
                      tier.featured
                        ? 'bg-white text-zinc-950 hover:bg-zinc-200'
                        : 'bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-white'
                    }`}
                  >
                    <span>{tier.ctaLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </article>
            </TiltCard3D>
          );
        })}
      </div>
    </section>
  );
}

export function FaqSection() {
  const [openId, setOpenId] = useState(FAQ_ITEMS[0].id);
  const [query, setQuery] = useState('');

  const filtered = filterFaqItems(FAQ_ITEMS, query);

  return (
    <section id="faq" className="bg-white dark:bg-zinc-900/50 border-t border-zinc-200 dark:border-zinc-800 py-20 lg:py-24">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-4 space-y-5">
          <div className="space-y-3">
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Frequently asked questions</p>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
              Clear answers on auditing, security, and deployment.
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Every answer reflects FinDash&apos;s real server-side architecture and Gemini auditing workflow.
            </p>
          </div>

          <div className="relative">
            <label htmlFor="faq-search" className="sr-only">
              Search FAQs
            </label>
            <Search
              className="w-4 h-4 text-zinc-400 dark:text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="faq-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter questions (e.g. CSV, RBAC, Gemini)"
              className="w-full h-10 pl-9 pr-3 text-sm bg-[#FAFAFB] dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-md text-zinc-950 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
            />
          </div>
        </div>

        <div className="lg:col-span-8 divide-y divide-zinc-200 dark:divide-zinc-800 border-y border-zinc-200 dark:border-zinc-800">
          {filtered.length === 0 ? (
            <div className="py-10 text-sm text-zinc-500 dark:text-zinc-400 flex items-center justify-between gap-4">
              <span>No FAQ entries match &ldquo;{query}&rdquo;.</span>
              <button
                type="button"
                onClick={() => setQuery('')}
                className="text-xs font-medium text-zinc-950 dark:text-zinc-100 underline underline-offset-4 whitespace-nowrap"
              >
                Clear search
              </button>
            </div>
          ) : (
            filtered.map((item) => {
              const isOpen = openId === item.id;
              return (
                <div key={item.id} className="py-5">
                  <h3>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={`${item.id}-panel`}
                      onClick={() => setOpenId(isOpen ? null : item.id)}
                      className="w-full flex items-start justify-between gap-6 text-left group"
                    >
                      <span className="space-y-1">
                        <span className="block text-xs font-medium text-zinc-500 dark:text-zinc-400">
                          {item.topic}
                        </span>
                        <span className="block text-sm sm:text-base font-semibold text-zinc-950 dark:text-zinc-50 group-hover:text-zinc-700 dark:group-hover:text-zinc-300">
                          {item.question}
                        </span>
                      </span>
                      <ChevronDown
                        aria-hidden="true"
                        className={`w-4 h-4 text-zinc-500 dark:text-zinc-400 shrink-0 mt-1 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-zinc-950 dark:text-zinc-100' : ''
                        }`}
                      />
                    </button>
                  </h3>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={`${item.id}-panel`}
                        role="region"
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                        className="pt-3 pr-8 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed"
                      >
                        {item.answer}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}

export function WalkthroughCtaSection({ workspaceHref, isSignedIn }) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submittedEmail, setSubmittedEmail] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    const result = validateWorkEmail(email);
    if (!result.valid) {
      setError(result.error);
      return;
    }
    setError('');
    setSubmittedEmail(result.email);
    setEmail('');
  };

  return (
    <section
      id="walkthrough"
      className="max-w-[1200px] mx-auto px-4 sm:px-8 py-20 lg:py-24"
    >
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-4">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Get started</p>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
            Inspect your ledger with automated oversight today.
          </h2>
          <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
            Launch the live FinDash workspace immediately to test cashflow analytics, Smart Capture, and Gemini outlier flags, or leave your work email for an enterprise architecture walkthrough.
          </p>
          <div className="pt-2">
            <Link
              to={workspaceHref}
              className="inline-flex items-center justify-center gap-2 h-11 px-6 text-sm font-medium text-white dark:text-zinc-950 bg-zinc-950 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white rounded-md whitespace-nowrap"
            >
              <span>{isSignedIn ? 'Open FinDash workspace' : 'Launch workspace'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6 lg:border-l lg:border-zinc-200 dark:lg:border-zinc-800 lg:pl-10">
          {submittedEmail ? (
            <div className="p-6 bg-[#FAFAFB] dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-md space-y-3">
              <p className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">Walkthrough checklist prepared</p>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                We noted <span className="font-mono text-zinc-900 dark:text-zinc-100">{submittedEmail}</span> for an enterprise deployment walkthrough. You can also explore the live ledger right now using the workspace button.
              </p>
              <button
                type="button"
                onClick={() => setSubmittedEmail('')}
                className="text-xs font-medium text-zinc-950 dark:text-zinc-100 underline underline-offset-4"
              >
                Use a different email
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-3">
              <label htmlFor="walkthrough-email" className="block text-sm font-medium text-zinc-950 dark:text-zinc-50">
                Request an architecture walkthrough
              </label>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Receive deployment specs for MongoDB persistence, RBAC bootstrap, and Gemini audit thresholds.
              </p>
              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <input
                  id="walkthrough-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="finance@company.com"
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? 'walkthrough-email-error' : undefined}
                  className="flex-1 h-11 px-3.5 text-sm bg-[#FAFAFB] dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-md text-zinc-950 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
                />
                <button
                  type="submit"
                  className="h-11 px-5 text-sm font-medium text-zinc-950 dark:text-zinc-100 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 border border-zinc-300 dark:border-zinc-700 rounded-md whitespace-nowrap shrink-0"
                >
                  Request walkthrough
                </button>
              </div>
              {error && (
                <p id="walkthrough-email-error" role="alert" className="text-xs text-red-700 dark:text-red-400">
                  {error}
                </p>
              )}
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
