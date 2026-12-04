const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const compactCurrencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
});

export function formatCurrency(value, options = {}) {
  const num = Number(value) || 0;
  if (options.compact) {
    return compactCurrencyFormatter.format(num);
  }
  if (options.signed) {
    const absFormatted = currencyFormatter.format(Math.abs(num));
    if (num > 0) return `+${absFormatted}`;
    if (num < 0) return `-${absFormatted}`;
    return absFormatted;
  }
  return currencyFormatter.format(num);
}

export function formatShortDate(dateValue) {
  if (!dateValue) return '—';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  }).format(d);
}

export function formatMonthLabel(year, month) {
  const d = new Date(Date.UTC(year, month - 1, 1));
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    year: '2-digit',
    timeZone: 'UTC',
  }).format(d);
}

export function mergeMonthlyTrends(rawTrends = []) {
  const map = new Map();
  for (const item of rawTrends) {
    const year = item?._id?.year;
    const month = item?._id?.month;
    const type = item?._id?.type;
    if (!year || !month) continue;
    const key = `${year}-${String(month).padStart(2, '0')}`;
    const entry = map.get(key) || {
      key,
      label: formatMonthLabel(year, month),
      income: 0,
      expense: 0,
      net: 0,
    };
    const total = Number(item.total) || 0;
    if (type === 'income') entry.income = Math.round((entry.income + total) * 100) / 100;
    if (type === 'expense') entry.expense = Math.round((entry.expense + total) * 100) / 100;
    entry.net = Math.round((entry.income - entry.expense) * 100) / 100;
    map.set(key, entry);
  }
  return Array.from(map.values()).sort((a, b) => a.key.localeCompare(b.key));
}

export function buildCategoryBreakdown(rawCategories = []) {
  const items = rawCategories.map((c) => ({
    category: c?._id?.category || 'Uncategorized',
    type: c?._id?.type || 'expense',
    total: Number(c?.total) || 0,
  }));

  const grandTotal = items.reduce((acc, item) => acc + item.total, 0);

  return items
    .sort((a, b) => b.total - a.total)
    .map((item) => ({
      ...item,
      share: grandTotal > 0 ? Math.round((item.total / grandTotal) * 1000) / 10 : 0,
    }));
}

export function computeSavingsRate(totalIncome, totalExpenses) {
  const income = Number(totalIncome) || 0;
  const expenses = Number(totalExpenses) || 0;
  if (income <= 0) return null;
  return Math.round(((income - expenses) / income) * 1000) / 10;
}

export function getDateRangeParams(rangeKey, now = new Date()) {
  if (rangeKey === 'month') {
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    return { startDate: start.toISOString() };
  }
  if (rangeKey === '90d') {
    const start = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
    return { startDate: start.toISOString() };
  }
  return {};
}

export function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
