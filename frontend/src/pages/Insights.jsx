import { useEffect, useState, useCallback } from 'react';
import { Plus, Trash2, X, FileText, RefreshCw } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { formatCurrency } from '../utils/finance';

const SEVERITY_TEXT = {
  high: 'text-red-600 dark:text-red-400',
  medium: 'text-amber-700 dark:text-amber-400',
  low: 'text-zinc-500 dark:text-zinc-400',
};

const BUDGET_STATUS_META = {
  exceeded: {
    label: 'Exceeded',
    textClass: 'text-red-600 dark:text-red-400',
    barClass: 'bg-red-600 dark:bg-red-500',
  },
  near_limit: {
    label: 'Near limit',
    textClass: 'text-amber-700 dark:text-amber-400',
    barClass: 'bg-amber-600 dark:bg-amber-500',
  },
  on_track: {
    label: 'On track',
    textClass: 'text-emerald-700 dark:text-emerald-400',
    barClass: 'bg-emerald-600 dark:bg-emerald-500',
  },
};

function formatGeneratedTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

export default function Insights() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // On-demand Gemini CFO Brief state
  const [brief, setBrief] = useState(null);
  const [briefLoading, setBriefLoading] = useState(false);
  const [briefError, setBriefError] = useState('');

  // Budget create/update modal state
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [budgetForm, setBudgetForm] = useState({ category: '', monthlyLimit: '' });
  const [budgetSaving, setBudgetSaving] = useState(false);
  const [budgetModalError, setBudgetModalError] = useState('');

  // Inline budget delete confirmation
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.get('/insights/overview');
      setOverview(res.data || null);
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to load financial intelligence.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  useEffect(() => {
    if (!budgetModalOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setBudgetModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [budgetModalOpen]);

  const handleGenerateBrief = async () => {
    setBriefLoading(true);
    setBriefError('');
    try {
      const res = await api.post('/ai/brief');
      setBrief(res.data || null);
    } catch (err) {
      setBriefError(err?.message || 'Unable to generate executive brief.');
    } finally {
      setBriefLoading(false);
    }
  };

  const handleSaveBudget = async (e) => {
    e.preventDefault();
    setBudgetModalError('');
    setBudgetSaving(true);
    try {
      await api.post('/budgets', {
        category: budgetForm.category.trim(),
        monthlyLimit: Number(budgetForm.monthlyLimit),
      });
      setBudgetModalOpen(false);
      setBudgetForm({ category: '', monthlyLimit: '' });
      fetchOverview();
    } catch (err) {
      const firstIssue = Array.isArray(err?.errors) && err.errors[0]?.message;
      setBudgetModalError(firstIssue || err?.message || 'Unable to save budget.');
    } finally {
      setBudgetSaving(false);
    }
  };

  const handleDeleteBudget = async (id) => {
    setDeletingId(id);
    setErrorMsg('');
    try {
      await api.delete(`/budgets/${id}`);
      setConfirmDeleteId(null);
      fetchOverview();
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to delete budget.');
    } finally {
      setDeletingId(null);
    }
  };

  const metrics = overview?.metrics || {};
  const budgets = overview?.budgets || [];
  const anomalies = overview?.anomalies || [];

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-8 py-8 space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
            Financial Intelligence
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Category budget controls, deterministic anomaly detection, and on-demand CFO briefs.
          </p>
        </div>

        <button
          type="button"
          onClick={handleGenerateBrief}
          disabled={briefLoading}
          className="inline-flex items-center justify-center gap-2 h-10 px-4 text-sm font-medium text-white dark:text-zinc-950 bg-zinc-950 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white rounded-md whitespace-nowrap self-start sm:self-auto disabled:opacity-50 transition-colors cursor-pointer"
        >
          {briefLoading ? (
            <RefreshCw className="w-4 h-4 animate-spin" />
          ) : (
            <FileText className="w-4 h-4" />
          )}
          <span>{briefLoading ? 'Generating brief...' : brief ? 'Refresh CFO brief' : 'Generate CFO brief'}</span>
        </button>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="px-4 py-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 rounded-lg text-sm flex items-center justify-between gap-4"
        >
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={fetchOverview}
            className="text-xs font-medium underline underline-offset-2 whitespace-nowrap"
          >
            Retry
          </button>
        </div>
      )}

      {/* Unified 4-Cell Metric Strip */}
      <section
        aria-label="Financial health metrics"
        className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 lg:divide-x divide-zinc-200 dark:divide-zinc-800"
      >
        <div className="p-6 space-y-1.5">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Monthly burn rate</p>
          {loading ? (
            <div className="h-8 w-32 bg-zinc-100 dark:bg-zinc-800 rounded animate-pulse" />
          ) : (
            <p className="text-[26px] leading-tight font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 tabular-figure">
              {formatCurrency(metrics.monthlyBurnRate || 0)}
            </p>
          )}
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Average outflow per active month</p>
        </div>

        <div className="p-6 space-y-1.5 sm:border-l lg:border-l-0 border-zinc-200 dark:border-zinc-800">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Operating margin</p>
          {loading ? (
            <div className="h-8 w-24 bg-zinc-100 dark:bg-zinc-800 rounded animate-pulse" />
          ) : (
            <p
              className={`text-[26px] leading-tight font-semibold tracking-tight tabular-figure ${
                (metrics.operatingMargin ?? 0) >= 0
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-red-600 dark:text-red-400'
              }`}
            >
              {metrics.operatingMargin !== null && metrics.operatingMargin !== undefined
                ? `${metrics.operatingMargin}%`
                : '—'}
            </p>
          )}
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Net income divided by inflows</p>
        </div>

        <div className="p-6 space-y-1.5 sm:border-t lg:border-t-0 border-zinc-200 dark:border-zinc-800">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Flagged anomalies</p>
          {loading ? (
            <div className="h-8 w-16 bg-zinc-100 dark:bg-zinc-800 rounded animate-pulse" />
          ) : (
            <p
              className={`text-[26px] leading-tight font-semibold tracking-tight tabular-figure ${
                (metrics.flaggedCount || 0) > 0
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-zinc-950 dark:text-zinc-50'
              }`}
            >
              {metrics.flaggedCount ?? 0}
            </p>
          )}
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Budget, outlier & concentration signals
          </p>
        </div>

        <div className="p-6 space-y-1.5 sm:border-t sm:border-l lg:border-t-0 lg:border-l-0 border-zinc-200 dark:border-zinc-800">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Tracked budgets</p>
          {loading ? (
            <div className="h-8 w-16 bg-zinc-100 dark:bg-zinc-800 rounded animate-pulse" />
          ) : (
            <p className="text-[26px] leading-tight font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 tabular-figure">
              {metrics.activeBudgets ?? budgets.length}
            </p>
          )}
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Active monthly category limits</p>
        </div>
      </section>

      {/* AI Executive Brief Output or Error */}
      {briefError && (
        <div
          role="alert"
          className="px-4 py-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 rounded-lg text-sm"
        >
          {briefError}
        </div>
      )}

      {brief && (
        <section
          aria-label="Executive CFO brief"
          className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg overflow-hidden"
        >
          <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-4 bg-zinc-50/60 dark:bg-zinc-950/60">
            <div>
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                Executive CFO Brief
              </p>
              <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50 mt-0.5">
                {brief.headline}
              </h2>
            </div>
            <div className="text-xs text-zinc-500 dark:text-zinc-400 tabular-figure whitespace-nowrap">
              Generated {formatGeneratedTime(brief.generatedAt)}
            </div>
          </div>

          <div className="p-6 space-y-6">
            <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed max-w-4xl">
              {brief.executiveSummary}
            </p>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2 border-t border-zinc-100 dark:border-zinc-800">
              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Risk flags
                </h3>
                {Array.isArray(brief.riskFlags) && brief.riskFlags.length > 0 ? (
                  <div className="divide-y divide-zinc-100 dark:divide-zinc-800 border border-zinc-200 dark:border-zinc-800 rounded-md">
                    {brief.riskFlags.map((flag, idx) => (
                      <div key={idx} className="p-4 space-y-1">
                        <div className="flex items-baseline justify-between gap-3">
                          <p className="text-sm font-medium text-zinc-950 dark:text-zinc-100">
                            {flag.title}
                          </p>
                          <span
                            className={`text-xs font-medium uppercase tracking-wide shrink-0 ${
                              SEVERITY_TEXT[flag.severity] || 'text-zinc-500 dark:text-zinc-400'
                            }`}
                          >
                            {flag.severity}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-600 dark:text-zinc-400">{flag.evidence}</p>
                        <p className="text-xs text-zinc-900 dark:text-zinc-200 font-medium pt-0.5">
                          Action: {flag.action}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    No material financial risks flagged.
                  </p>
                )}
              </div>

              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Savings opportunities
                </h3>
                {Array.isArray(brief.savingsOpportunities) && brief.savingsOpportunities.length > 0 ? (
                  <div className="divide-y divide-zinc-100 dark:divide-zinc-800 border border-zinc-200 dark:border-zinc-800 rounded-md">
                    {brief.savingsOpportunities.map((item, idx) => (
                      <div key={idx} className="p-4 space-y-1">
                        <div className="flex items-baseline justify-between gap-3">
                          <p className="text-sm font-medium text-zinc-950 dark:text-zinc-100">
                            {item.category}
                          </p>
                          <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400 shrink-0 tabular-figure">
                            {item.expectedImpact}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-600 dark:text-zinc-400">
                          {item.recommendation}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    No immediate cost reductions identified.
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Main Analytical Split: Category Budgets (7 cols) + Anomaly Radar (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Monthly Category Budgets */}
        <section className="lg:col-span-7 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
                Monthly category budgets
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Current month expense spend tracked against configured caps
              </p>
            </div>
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setBudgetModalError('');
                  setBudgetForm({ category: '', monthlyLimit: '' });
                  setBudgetModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium text-zinc-900 dark:text-zinc-100 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-md whitespace-nowrap transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Set budget</span>
              </button>
            )}
          </div>

          <div className="p-6 flex-1">
            {loading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="space-y-2">
                    <div className="h-4 w-full bg-zinc-100 dark:bg-zinc-800 rounded animate-pulse" />
                    <div className="h-2 w-2/3 bg-zinc-100 dark:bg-zinc-800 rounded animate-pulse" />
                  </div>
                ))}
              </div>
            ) : budgets.length === 0 ? (
              <div className="py-12 text-center border border-dashed border-zinc-200 dark:border-zinc-800 rounded-md px-4 space-y-2">
                <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
                  No category budgets configured
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Set monthly spending limits to trigger automated variance alerts.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {budgets.map((budget) => {
                  const statusMeta =
                    BUDGET_STATUS_META[budget.status] || BUDGET_STATUS_META.on_track;
                  const fillWidth = Math.min(Math.max(budget.utilization || 0, 0), 100);

                  return (
                    <div key={budget._id} className="space-y-2">
                      <div className="flex items-baseline justify-between gap-3">
                        <div className="flex items-baseline gap-2.5 min-w-0">
                          <span className="text-sm font-medium text-zinc-950 dark:text-zinc-100 truncate">
                            {budget.category}
                          </span>
                          <span className={`text-xs font-medium shrink-0 ${statusMeta.textClass}`}>
                            {statusMeta.label}
                          </span>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-xs text-zinc-600 dark:text-zinc-400 tabular-figure">
                            <span className="font-medium text-zinc-950 dark:text-zinc-100">
                              {formatCurrency(budget.spent)}
                            </span>{' '}
                            / {formatCurrency(budget.monthlyLimit)}
                            <span className="text-zinc-400 dark:text-zinc-500 ml-1.5">
                              ({budget.utilization}%)
                            </span>
                          </span>

                          {isAdmin && (
                            <div className="min-w-[28px] text-right">
                              {confirmDeleteId === budget._id ? (
                                <span className="inline-flex items-center gap-1.5 text-xs">
                                  <button
                                    type="button"
                                    disabled={deletingId === budget._id}
                                    onClick={() => handleDeleteBudget(budget._id)}
                                    className="font-medium text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300"
                                  >
                                    Remove
                                  </button>
                                  <span className="text-zinc-300 dark:text-zinc-700" aria-hidden="true">·</span>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
                                  >
                                    Cancel
                                  </button>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  aria-label={`Remove ${budget.category} budget`}
                                  onClick={() => setConfirmDeleteId(budget._id)}
                                  className="p-1 text-zinc-400 dark:text-zinc-500 hover:text-red-600 dark:hover:text-red-400 rounded"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="h-1.5 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${statusMeta.barClass}`}
                          style={{ width: `${fillWidth > 0 ? Math.max(fillWidth, 2) : 0}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Deterministic Anomaly & Variance Radar */}
        <section className="lg:col-span-5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800">
            <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
              Anomaly & variance radar
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Deterministic rules evaluated live across your ledger
            </p>
          </div>

          <div className="flex-1">
            {loading ? (
              <div className="p-6 space-y-3">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-14 bg-zinc-100 dark:bg-zinc-800 rounded animate-pulse" />
                ))}
              </div>
            ) : anomalies.length === 0 ? (
              <div className="p-8 text-center space-y-1.5">
                <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
                  All financial controls healthy
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  No budget overruns, statistical outliers, or concentration warnings detected.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {anomalies.map((item) => (
                  <div key={item.id} className="px-6 py-4 space-y-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="text-sm font-medium text-zinc-950 dark:text-zinc-100">
                        {item.title}
                      </p>
                      <span
                        className={`text-xs font-medium uppercase tracking-wide shrink-0 ${
                          SEVERITY_TEXT[item.severity] || 'text-zinc-500 dark:text-zinc-400'
                        }`}
                      >
                        {item.severity}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Set Monthly Budget Modal */}
      {budgetModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="budget-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/45 dark:bg-black/70"
        >
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg max-w-md w-full shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
              <h2
                id="budget-modal-title"
                className="text-base font-semibold text-zinc-950 dark:text-zinc-50"
              >
                Set monthly category budget
              </h2>
              <button
                type="button"
                onClick={() => setBudgetModalOpen(false)}
                aria-label="Close dialog"
                className="p-1 text-zinc-400 dark:text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveBudget} className="p-6 space-y-4">
              {budgetModalError && (
                <div
                  role="alert"
                  className="px-3 py-2 text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-md"
                >
                  {budgetModalError}
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="budget-category"
                  className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Category name
                </label>
                <input
                  id="budget-category"
                  type="text"
                  required
                  value={budgetForm.category}
                  onChange={(e) =>
                    setBudgetForm((prev) => ({ ...prev, category: e.target.value }))
                  }
                  className="w-full h-10 px-3 text-sm bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-md text-zinc-950 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-zinc-950 dark:focus:border-zinc-400"
                  placeholder="e.g. Cloud Hosting, Rent, Marketing"
                />
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Existing categories will be updated with the new monthly cap.
                </p>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="budget-limit"
                  className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Monthly limit (USD)
                </label>
                <div className="relative">
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-0 left-0 pl-3 flex items-center text-sm text-zinc-400 dark:text-zinc-500 pointer-events-none"
                  >
                    $
                  </span>
                  <input
                    id="budget-limit"
                    type="number"
                    required
                    min="1"
                    step="1"
                    value={budgetForm.monthlyLimit}
                    onChange={(e) =>
                      setBudgetForm((prev) => ({ ...prev, monthlyLimit: e.target.value }))
                    }
                    className="w-full h-10 pl-7 pr-3 text-sm tabular-figure bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-md text-zinc-950 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-zinc-950 dark:focus:border-zinc-400"
                    placeholder="1500"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setBudgetModalOpen(false)}
                  className="h-9 px-4 text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md hover:bg-zinc-50 dark:hover:bg-zinc-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={budgetSaving}
                  className="h-9 px-4 text-xs font-medium text-white dark:text-zinc-950 bg-zinc-950 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white rounded-md disabled:opacity-50"
                >
                  {budgetSaving ? 'Saving...' : 'Save budget'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
