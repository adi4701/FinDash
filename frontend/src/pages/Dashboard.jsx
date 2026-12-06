import { useEffect, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  formatCurrency,
  formatShortDate,
  mergeMonthlyTrends,
  buildCategoryBreakdown,
  computeSavingsRate,
  getDateRangeParams,
} from '../utils/finance';
import { DiscrepancyBadge, DiscrepancyDetailModal } from '../components/DiscrepancyBadge';

const RANGE_OPTIONS = [
  { key: 'all', label: 'All time' },
  { key: '90d', label: 'Last 90 days' },
  { key: 'month', label: 'This month' },
];

function CashflowTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  const income = payload.find((p) => p.dataKey === 'income')?.value ?? 0;
  const expense = payload.find((p) => p.dataKey === 'expense')?.value ?? 0;
  const net = income - expense;

  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md px-3.5 py-2.5 shadow-sm text-xs space-y-1.5 min-w-[168px]">
      <p className="font-medium text-zinc-950 dark:text-zinc-100 border-b border-zinc-100 dark:border-zinc-800 pb-1">
        {label}
      </p>
      <div className="flex items-center justify-between gap-4">
        <span className="text-zinc-600 dark:text-zinc-400">Income</span>
        <span className="tabular-figure font-medium text-emerald-700 dark:text-emerald-400">
          {formatCurrency(income)}
        </span>
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="text-zinc-600 dark:text-zinc-400">Expenses</span>
        <span className="tabular-figure font-medium text-zinc-900 dark:text-zinc-100">
          {formatCurrency(expense)}
        </span>
      </div>
      <div className="flex items-center justify-between gap-4 border-t border-zinc-100 dark:border-zinc-800 pt-1">
        <span className="text-zinc-500 dark:text-zinc-400">Net</span>
        <span
          className={`tabular-figure font-medium ${
            net >= 0
              ? 'text-emerald-700 dark:text-emerald-400'
              : 'text-red-600 dark:text-red-400'
          }`}
        >
          {formatCurrency(net, { signed: true })}
        </span>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { isDark } = useTheme();
  const [range, setRange] = useState('all');
  const [summary, setSummary] = useState(null);
  const [trends, setTrends] = useState([]);
  const [categories, setCategories] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);
  const [auditFlags, setAuditFlags] = useState([]);
  const [activeFlag, setActiveFlag] = useState(null);
  const [updatingFlag, setUpdatingFlag] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const canViewRecords = user?.role === 'admin' || user?.role === 'analyst';

  const fetchDashboard = useCallback(async (selectedRange) => {
    setLoading(true);
    setError('');
    try {
      const rangeParams = getDateRangeParams(selectedRange);
      const qs = new URLSearchParams(rangeParams).toString();
      const suffix = qs ? `?${qs}` : '';

      const requests = [
        api.get(`/dashboard/summary${suffix}`),
        api.get(`/dashboard/monthly-trends${suffix}`),
        api.get(`/dashboard/category-totals${suffix}`),
        api.get('/dashboard/recent-activity'),
      ];
      if (canViewRecords) {
        requests.push(api.get('/audit/anomalies').catch(() => ({ data: { flags: [] } })));
      }

      const [sumRes, trendRes, catRes, recentRes, anomaliesRes] = await Promise.all(requests);

      setSummary(sumRes.data);
      setTrends(mergeMonthlyTrends(trendRes.data));
      setCategories(buildCategoryBreakdown(catRes.data));
      setRecentActivity(Array.isArray(recentRes.data) ? recentRes.data : []);
      if (anomaliesRes?.data && Array.isArray(anomaliesRes.data.flags)) {
        setAuditFlags(anomaliesRes.data.flags);
      }
    } catch (err) {
      setError(err?.message || 'Unable to load dashboard analytics.');
    } finally {
      setLoading(false);
    }
  }, [canViewRecords]);

  useEffect(() => {
    fetchDashboard(range);
  }, [range, fetchDashboard]);

  const flagsByRecordId = useMemo(() => {
    const map = new Map();
    for (const flag of auditFlags) {
      if (!flag.recordId || flag.status === 'dismissed') continue;
      if (!map.has(flag.recordId)) map.set(flag.recordId, flag);
    }
    return map;
  }, [auditFlags]);

  const handleUpdateFlagStatus = async (flagId, status) => {
    setUpdatingFlag(true);
    try {
      const res = await api.patch(`/audit/anomalies/${flagId}`, { status });
      const updated = res.data;
      setAuditFlags((prev) => prev.map((f) => (f._id === flagId ? updated : f)));
      setActiveFlag((prev) => (prev && prev._id === flagId ? updated : prev));
    } catch {
      // Ignore inline error on dashboard quick view
    } finally {
      setUpdatingFlag(false);
    }
  };

  const totalIncome = summary?.totalIncome || 0;
  const totalExpenses = summary?.totalExpenses || 0;
  const netBalance = summary?.netBalance || 0;
  const savingsRate = computeSavingsRate(totalIncome, totalExpenses);
  const expenseRatio =
    totalIncome > 0 ? Math.round((totalExpenses / totalIncome) * 1000) / 10 : null;

  const chartGridStroke = isDark ? '#27272A' : '#E4E4E7';
  const chartTickFill = isDark ? '#A1A1AA' : '#71717A';
  const chartCursorFill = isDark ? '#18181B' : '#F4F4F5';
  const incomeBarFill = isDark ? '#10B981' : '#059669';
  const expenseBarFill = isDark ? '#E4E4E7' : '#18181B';

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-8 py-8 space-y-8">
      {/* Page Header & Range Control */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
            Overview
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Consolidated cashflow, category distribution, and latest ledger activity.
          </p>
        </div>

        <div
          role="group"
          aria-label="Date range filter"
          className="inline-flex items-center p-1 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md self-start sm:self-auto"
        >
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setRange(opt.key)}
              className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap transition-colors cursor-pointer ${
                range === opt.key
                  ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-4 px-4 py-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-lg text-sm text-red-700 dark:text-red-300"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => fetchDashboard(range)}
            className="text-xs font-medium underline underline-offset-2 whitespace-nowrap"
          >
            Retry
          </button>
        </div>
      )}

      {/* Unified 3-Column Metric Strip */}
      <section
        aria-label="Key financial metrics"
        className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-zinc-200 dark:divide-zinc-800"
      >
        <div className="p-6 space-y-2">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Total income</p>
          {loading ? (
            <div className="h-8 w-36 bg-zinc-100 dark:bg-zinc-800 rounded animate-pulse" />
          ) : (
            <p className="text-[28px] leading-tight font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 tabular-figure">
              {formatCurrency(totalIncome)}
            </p>
          )}
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Recorded inflows{range === 'all' ? ' to date' : ` · ${RANGE_OPTIONS.find((r) => r.key === range)?.label}`}
          </p>
        </div>

        <div className="p-6 space-y-2">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Total expenses</p>
          {loading ? (
            <div className="h-8 w-36 bg-zinc-100 dark:bg-zinc-800 rounded animate-pulse" />
          ) : (
            <p className="text-[28px] leading-tight font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 tabular-figure">
              {formatCurrency(totalExpenses)}
            </p>
          )}
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {expenseRatio !== null
              ? `${expenseRatio}% of total income`
              : 'Recorded outflows in period'}
          </p>
        </div>

        <div className="p-6 space-y-2">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Net balance</p>
          {loading ? (
            <div className="h-8 w-36 bg-zinc-100 dark:bg-zinc-800 rounded animate-pulse" />
          ) : (
            <p
              className={`text-[28px] leading-tight font-semibold tracking-tight tabular-figure ${
                netBalance >= 0
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-red-600 dark:text-red-400'
              }`}
            >
              {formatCurrency(netBalance)}
            </p>
          )}
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {savingsRate !== null
              ? `${savingsRate}% net operating margin`
              : 'Income minus expenses'}
          </p>
        </div>
      </section>

      {/* Analytical Split: Monthly Cashflow + Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-6 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
                Cashflow by month
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Monthly comparison of recorded income and expenses
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-zinc-600 dark:text-zinc-400">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-xs bg-emerald-600 dark:bg-emerald-500 inline-block"
                  aria-hidden="true"
                />
                Income
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-xs bg-zinc-900 dark:bg-zinc-200 inline-block"
                  aria-hidden="true"
                />
                Expenses
              </span>
            </div>
          </div>

          <div className="h-72 w-full">
            {loading ? (
              <div className="h-full w-full bg-zinc-50 dark:bg-zinc-800/60 rounded animate-pulse" />
            ) : trends.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center border border-dashed border-zinc-200 dark:border-zinc-800 rounded-md p-6">
                <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  No cashflow data in this range
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                  Switch to All time or log a new record to populate monthly trends.
                </p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trends} barGap={6} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chartGridStroke} />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: chartTickFill, fontSize: 12, fontFamily: 'IBM Plex Mono' }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    width={56}
                    tickFormatter={(val) => formatCurrency(val, { compact: true })}
                    tick={{ fill: chartTickFill, fontSize: 12, fontFamily: 'IBM Plex Mono' }}
                  />
                  <Tooltip content={<CashflowTooltip />} cursor={{ fill: chartCursorFill }} />
                  <Bar dataKey="income" fill={incomeBarFill} radius={[3, 3, 0, 0]} maxBarSize={44} />
                  <Bar dataKey="expense" fill={expenseBarFill} radius={[3, 3, 0, 0]} maxBarSize={44} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section className="lg:col-span-5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-6 flex flex-col">
          <div className="mb-6">
            <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
              Category breakdown
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Share of total transaction volume by category
            </p>
          </div>

          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="space-y-2">
                  <div className="h-4 w-full bg-zinc-100 dark:bg-zinc-800 rounded animate-pulse" />
                  <div className="h-1.5 w-2/3 bg-zinc-100 dark:bg-zinc-800 rounded animate-pulse" />
                </div>
              ))}
            </div>
          ) : categories.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center border border-dashed border-zinc-200 dark:border-zinc-800 rounded-md p-6">
              <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">No categories yet</p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                Category totals appear once transactions are recorded.
              </p>
            </div>
          ) : (
            <div className="space-y-4 flex-1">
              {categories.slice(0, 6).map((item) => (
                <div key={`${item.type}-${item.category}`} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <div className="flex items-baseline gap-2 min-w-0">
                      <span className="font-medium text-zinc-900 dark:text-zinc-100 truncate">
                        {item.category}
                      </span>
                      <span className="text-xs text-zinc-400 dark:text-zinc-500 shrink-0">
                        {item.type === 'income' ? 'Income' : 'Expense'}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-2.5 shrink-0 tabular-figure">
                      <span className="font-medium text-zinc-950 dark:text-zinc-100">
                        {formatCurrency(item.total)}
                      </span>
                      <span className="text-xs text-zinc-500 dark:text-zinc-400 w-10 text-right">
                        {item.share}%
                      </span>
                    </div>
                  </div>
                  <div className="h-1.5 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        item.type === 'income'
                          ? 'bg-emerald-600 dark:bg-emerald-500'
                          : 'bg-zinc-900 dark:bg-zinc-200'
                      }`}
                      style={{ width: `${Math.max(item.share, 2)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Recent Activity Ledger */}
      <section className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
              Recent activity
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Latest 10 entries across the ledger
            </p>
          </div>
          {canViewRecords && (
            <Link
              to="/records"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white whitespace-nowrap"
            >
              <span>View all records</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="h-9 bg-zinc-100 dark:bg-zinc-800 rounded animate-pulse" />
            ))}
          </div>
        ) : recentActivity.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
              No recent transactions
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
              New income and expense entries will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/50 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  <th className="py-2.5 px-6">Date</th>
                  <th className="py-2.5 px-6">Category</th>
                  <th className="py-2.5 px-6">Notes</th>
                  <th className="py-2.5 px-6">Type</th>
                  <th className="py-2.5 px-6 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70 text-sm">
                {recentActivity.map((item) => {
                  const isIncome = item.type === 'income';
                  const signedVal = isIncome ? item.amount : -item.amount;
                  const rowFlag = flagsByRecordId.get(String(item._id));
                  return (
                    <tr
                      key={item._id}
                      className={
                        rowFlag && rowFlag.status === 'open'
                          ? 'bg-red-50/30 dark:bg-red-950/25 hover:bg-red-50/50 dark:hover:bg-red-950/40'
                          : 'hover:bg-zinc-50/80 dark:hover:bg-zinc-800/50'
                      }
                    >
                      <td className="py-3 px-6 text-xs text-zinc-500 dark:text-zinc-400 tabular-figure whitespace-nowrap">
                        {formatShortDate(item.date)}
                      </td>
                      <td className="py-3 px-6 font-medium text-zinc-950 dark:text-zinc-100 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span>{item.category}</span>
                          {rowFlag && (
                            <DiscrepancyBadge
                              flag={rowFlag}
                              compact
                              onClick={setActiveFlag}
                            />
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-6 text-zinc-500 dark:text-zinc-400 truncate max-w-[280px]">
                        {item.notes || '—'}
                      </td>
                      <td className="py-3 px-6 text-xs whitespace-nowrap">
                        <span
                          className={
                            isIncome
                              ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                              : 'text-zinc-600 dark:text-zinc-400'
                          }
                        >
                          {isIncome ? 'Income' : 'Expense'}
                        </span>
                      </td>
                      <td
                        className={`py-3 px-6 text-right font-medium tabular-figure whitespace-nowrap ${
                          isIncome
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-zinc-950 dark:text-zinc-100'
                        }`}
                      >
                        {formatCurrency(signedVal, { signed: true })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <DiscrepancyDetailModal
        flag={activeFlag}
        onClose={() => setActiveFlag(null)}
        onUpdateStatus={handleUpdateFlagStatus}
        updating={updatingFlag}
      />
    </div>
  );
}
