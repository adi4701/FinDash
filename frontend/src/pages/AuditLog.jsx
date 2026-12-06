import { useEffect, useState, useCallback } from 'react';
import { ShieldAlert, RefreshCw } from 'lucide-react';
import api from '../api/axios';
import { formatCurrency, formatShortDate } from '../utils/finance';
import {
  DiscrepancyBadge,
  DiscrepancyDetailModal,
  PATTERN_LABELS,
} from '../components/DiscrepancyBadge';

const ENTITY_TABS = [
  { key: '', label: 'All' },
  { key: 'record', label: 'Records' },
  { key: 'budget', label: 'Budgets' },
  { key: 'user', label: 'Team' },
  { key: 'ai', label: 'AI' },
];

const FLAG_TABS = [
  { key: 'open', label: 'Open' },
  { key: 'all', label: 'All' },
];

const ENTITY_LABELS = {
  record: 'Record',
  budget: 'Budget',
  user: 'Team',
  ai: 'AI',
  auth: 'Auth',
};

function formatAuditTimestamp(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function AuditLog() {
  const [entityFilter, setEntityFilter] = useState('');
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Automated Gemini discrepancy audit state
  const [flagFilter, setFlagFilter] = useState('open');
  const [flags, setFlags] = useState([]);
  const [flagSummary, setFlagSummary] = useState({ openCount: 0, highCount: 0, mediumCount: 0, lowCount: 0 });
  const [lastScan, setLastScan] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState('');
  const [activeFlag, setActiveFlag] = useState(null);
  const [updatingFlag, setUpdatingFlag] = useState(false);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const params = new URLSearchParams({ limit: '100' });
      if (entityFilter) params.append('entityType', entityFilter);
      const res = await api.get(`/audit?${params.toString()}`);
      setEvents(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to load audit trail.');
    } finally {
      setLoading(false);
    }
  }, [entityFilter]);

  const fetchAnomalies = useCallback(async () => {
    try {
      const res = await api.get('/audit/anomalies');
      if (res.data) {
        setFlags(Array.isArray(res.data.flags) ? res.data.flags : []);
        setFlagSummary(res.data.summary || { openCount: 0, highCount: 0, mediumCount: 0, lowCount: 0 });
        setLastScan(res.data.lastScan || null);
      }
    } catch {
      // Non-fatal: primary table still loads
    }
  }, []);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  useEffect(() => {
    fetchAnomalies();
  }, [fetchAnomalies]);

  const handleRunScan = async () => {
    setScanning(true);
    setScanError('');
    try {
      const res = await api.post('/audit/scan');
      if (res.data) {
        setFlags(Array.isArray(res.data.flags) ? res.data.flags : []);
        setFlagSummary(res.data.summary || { openCount: 0, highCount: 0, mediumCount: 0, lowCount: 0 });
        setLastScan(res.data.lastScan || null);
      }
      fetchLogs();
    } catch (err) {
      setScanError(err?.message || 'Unable to run Gemini transaction audit.');
      fetchAnomalies();
    } finally {
      setScanning(false);
    }
  };

  const handleUpdateFlagStatus = async (flagId, status) => {
    setUpdatingFlag(true);
    setScanError('');
    try {
      const res = await api.patch(`/audit/anomalies/${flagId}`, { status });
      const updated = res.data;
      setFlags((prev) => prev.map((f) => (f._id === flagId ? updated : f)));
      setActiveFlag((prev) => (prev && prev._id === flagId ? updated : prev));
      fetchAnomalies();
      fetchLogs();
    } catch (err) {
      setScanError(err?.message || 'Unable to update discrepancy status.');
    } finally {
      setUpdatingFlag(false);
    }
  };

  const visibleFlags =
    flagFilter === 'open' ? flags.filter((f) => f.status === 'open') : flags;

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-8 py-8 space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
            Audit Trail
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Automated Gemini fraud & outlier detection paired with an append-only compliance log.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRunScan}
          disabled={scanning}
          className="inline-flex items-center justify-center gap-2 h-10 px-4 text-sm font-medium text-white dark:text-zinc-950 bg-zinc-950 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white rounded-md whitespace-nowrap self-start sm:self-auto disabled:opacity-50 transition-colors cursor-pointer"
        >
          {scanning ? (
            <RefreshCw className="w-4 h-4 animate-spin" />
          ) : (
            <ShieldAlert className="w-4 h-4" />
          )}
          <span>{scanning ? 'Scanning ledger...' : 'Run AI audit scan'}</span>
        </button>
      </div>

      {/* Automated Gemini Fraud & Outlier Audit Panel */}
      <section
        aria-label="Automated Gemini discrepancy audit"
        className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
                Automated Gemini discrepancy audit
              </h2>
              {flagSummary.openCount > 0 && (
                <span className="text-xs font-medium text-red-700 dark:text-red-400 tabular-figure">
                  {flagSummary.openCount} open
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Triggers automatically on ledger writes to flag statistical outliers, duplicates, and structuring patterns.
              {lastScan?.status === 'completed' && lastScan?.completedAt && (
                <span className="tabular-figure">
                  {' '}
                  · Last scan {formatAuditTimestamp(lastScan.completedAt)} ({lastScan.analyzedRecordCount} records)
                </span>
              )}
            </p>
          </div>

          <div
            role="group"
            aria-label="Filter discrepancies"
            className="inline-flex items-center p-1 bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-md self-start sm:self-auto"
          >
            {FLAG_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFlagFilter(tab.key)}
                className={`px-3 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors cursor-pointer ${
                  flagFilter === tab.key
                    ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {(scanError || (lastScan?.status === 'failed' && lastScan?.error)) && (
          <div
            role="alert"
            className="mx-6 mt-4 px-4 py-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 rounded-md text-xs"
          >
            {scanError || lastScan.error}
          </div>
        )}

        {visibleFlags.length === 0 ? (
          <div className="px-6 py-10 text-center space-y-1">
            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
              {flagFilter === 'open' ? 'No open discrepancies flagged' : 'No audit flags recorded yet'}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {lastScan?.status === 'completed'
                ? 'Gemini reviewed the transaction log and found no active fraud or outlier patterns.'
                : 'New ledger writes automatically trigger a scan, or click "Run AI audit scan" above.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {visibleFlags.map((flag) => (
              <div
                key={flag._id}
                className="px-6 py-4 flex flex-col md:flex-row md:items-start justify-between gap-4 hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40"
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <DiscrepancyBadge flag={flag} onClick={setActiveFlag} />
                    <span className="text-sm font-medium text-zinc-950 dark:text-zinc-100">
                      {flag.title}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    {flag.explanation}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400 pt-0.5">
                    {flag.record && (
                      <span className="tabular-figure">
                        {flag.record.category} ·{' '}
                        {formatCurrency(
                          flag.record.type === 'income' ? flag.record.amount : -flag.record.amount,
                          { signed: true }
                        )}{' '}
                        · {formatShortDate(flag.record.date)}
                      </span>
                    )}
                    <span>{PATTERN_LABELS[flag.patternType] || flag.patternType}</span>
                    <span>
                      {flag.triggerSource === 'auto' ? 'Auto-triggered' : 'Manual scan'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-start">
                  <button
                    type="button"
                    onClick={() => setActiveFlag(flag)}
                    className="h-8 px-3 text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-md whitespace-nowrap"
                  >
                    Inspect
                  </button>
                  {flag.status === 'open' && (
                    <button
                      type="button"
                      disabled={updatingFlag}
                      onClick={() => handleUpdateFlagStatus(flag._id, 'acknowledged')}
                      className="h-8 px-3 text-xs font-medium text-zinc-900 dark:text-zinc-100 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-md whitespace-nowrap disabled:opacity-50"
                    >
                      Acknowledge
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {errorMsg && (
        <div
          role="alert"
          className="px-4 py-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 rounded-lg text-sm"
        >
          {errorMsg}
        </div>
      )}

      {/* Compliance Activity Log Section */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
              Compliance event log
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Chronological history of ledger mutations, budget caps, access changes, and AI runs.
            </p>
          </div>

          <div
            role="group"
            aria-label="Filter audit events by entity"
            className="inline-flex items-center p-1 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md self-start sm:self-auto"
          >
            {ENTITY_TABS.map((tab) => (
              <button
                key={tab.label}
                type="button"
                onClick={() => setEntityFilter(tab.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap transition-colors cursor-pointer ${
                  entityFilter === tab.key
                    ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg overflow-hidden">
          {loading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3, 4, 5].map((n) => (
                <div key={n} className="h-10 bg-zinc-100 dark:bg-zinc-800 rounded animate-pulse" />
              ))}
            </div>
          ) : events.length === 0 ? (
            <div className="px-6 py-16 text-center space-y-1.5">
              <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                No audit events recorded
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {entityFilter
                  ? 'No events match this entity filter yet.'
                  : 'Ledger edits, CSV exports, and budget changes will appear here automatically.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/50 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    <th className="py-2.5 px-6">Timestamp</th>
                    <th className="py-2.5 px-6">Actor</th>
                    <th className="py-2.5 px-6">Action</th>
                    <th className="py-2.5 px-6">Entity</th>
                    <th className="py-2.5 px-6">Summary</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70 text-sm">
                  {events.map((event) => (
                    <tr key={event._id} className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/50">
                      <td className="py-3 px-6 text-xs text-zinc-500 dark:text-zinc-400 tabular-figure whitespace-nowrap">
                        {formatAuditTimestamp(event.createdAt)}
                      </td>
                      <td className="py-3 px-6 whitespace-nowrap">
                        <span className="font-medium text-zinc-950 dark:text-zinc-100">
                          {event.actorName || 'System'}
                        </span>
                        {event.actorRole && (
                          <span className="ml-2 text-xs text-zinc-400 dark:text-zinc-500 capitalize">
                            {event.actorRole}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-6 text-xs font-mono text-zinc-700 dark:text-zinc-300 whitespace-nowrap">
                        {event.action}
                      </td>
                      <td className="py-3 px-6 text-xs text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
                        {ENTITY_LABELS[event.entityType] || event.entityType}
                      </td>
                      <td className="py-3 px-6 text-zinc-600 dark:text-zinc-300">{event.summary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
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
