import { useEffect } from 'react';
import { X, Check, Ban, RotateCcw } from 'lucide-react';
import { formatCurrency, formatShortDate } from '../utils/finance';

export const PATTERN_LABELS = {
  outlier_amount: 'Amount outlier',
  duplicate_suspect: 'Duplicate suspect',
  split_structuring: 'Split structuring',
  velocity_spike: 'Velocity spike',
  unusual_category: 'Unusual category',
  policy_discrepancy: 'Policy discrepancy',
};

const BADGE_STYLES = {
  high: {
    container:
      'bg-red-50 dark:bg-red-950/45 text-red-800 dark:text-red-300 border-red-200 dark:border-red-900/60 hover:bg-red-100/80 dark:hover:bg-red-950/70',
    divider: 'bg-red-200 dark:bg-red-800/70',
    label: 'High risk',
  },
  medium: {
    container:
      'bg-amber-50 dark:bg-amber-950/45 text-amber-900 dark:text-amber-300 border-amber-200 dark:border-amber-900/60 hover:bg-amber-100/80 dark:hover:bg-amber-950/70',
    divider: 'bg-amber-200 dark:bg-amber-800/70',
    label: 'Review',
  },
  low: {
    container:
      'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:bg-zinc-200/70 dark:hover:bg-zinc-700',
    divider: 'bg-zinc-300 dark:bg-zinc-600',
    label: 'Notice',
  },
};

function DiscrepancyEmblem({ className = 'w-3.5 h-3.5' }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path
        d="M5.2 1.75h5.6l3.45 3.45v5.6l-3.45 3.45H5.2L1.75 10.8V5.2L5.2 1.75Z"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      <path
        d="M8 5v3.5M8 10.9h.01"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function DiscrepancyBadge({ flag, onClick, compact = false }) {
  if (!flag) return null;

  const isResolved = flag.status !== 'open';
  const style = isResolved
    ? {
        container:
          'bg-zinc-50 dark:bg-zinc-900 text-zinc-500 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800',
        divider: 'bg-zinc-200 dark:bg-zinc-700',
        label: flag.status === 'acknowledged' ? 'Acknowledged' : 'Dismissed',
      }
    : BADGE_STYLES[flag.severity] || BADGE_STYLES.medium;

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        if (onClick) onClick(flag);
      }}
      title={`${flag.title} (Risk ${flag.riskScore}/100) — click to inspect`}
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 border rounded text-[11px] font-medium leading-4 whitespace-nowrap transition-colors cursor-pointer ${style.container}`}
    >
      <DiscrepancyEmblem className="w-3 h-3" />
      <span>{compact ? style.label : `${style.label} · ${PATTERN_LABELS[flag.patternType] || 'Discrepancy'}`}</span>
      <span className={`w-px h-3 ${style.divider}`} aria-hidden="true" />
      <span className="tabular-figure font-semibold">{flag.riskScore}</span>
    </button>
  );
}

export function DiscrepancyDetailModal({ flag, onClose, onUpdateStatus, updating = false }) {
  useEffect(() => {
    if (!flag) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [flag, onClose]);

  if (!flag) return null;

  const patternLabel = PATTERN_LABELS[flag.patternType] || 'Discrepancy';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="discrepancy-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/45 dark:bg-black/70"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg max-w-lg w-full shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-start justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <DiscrepancyBadge flag={flag} compact />
              <span className="text-xs text-zinc-500 dark:text-zinc-400">{patternLabel}</span>
            </div>
            <h2
              id="discrepancy-modal-title"
              className="text-base font-semibold text-zinc-950 dark:text-zinc-50 leading-snug"
            >
              {flag.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close discrepancy details"
            className="p-1 text-zinc-400 dark:text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 rounded shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Risk score gauge */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-zinc-600 dark:text-zinc-400">Forensic risk score</span>
              <span className="tabular-figure font-semibold text-zinc-950 dark:text-zinc-100">
                {flag.riskScore} / 100
              </span>
            </div>
            <div className="h-1.5 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  flag.severity === 'high'
                    ? 'bg-red-600 dark:bg-red-500'
                    : flag.severity === 'medium'
                    ? 'bg-amber-600 dark:bg-amber-500'
                    : 'bg-zinc-500 dark:bg-zinc-400'
                }`}
                style={{ width: `${Math.min(Math.max(flag.riskScore || 0, 4), 100)}%` }}
              />
            </div>
          </div>

          {/* Linked transaction context */}
          {flag.record && (
            <div className="p-3.5 bg-zinc-50 dark:bg-zinc-950/70 border border-zinc-200 dark:border-zinc-800 rounded-md space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Flagged transaction
              </p>
              <div className="flex items-baseline justify-between gap-4 text-sm">
                <span className="font-medium text-zinc-950 dark:text-zinc-100">
                  {flag.record.category}
                </span>
                <span
                  className={`font-semibold tabular-figure ${
                    flag.record.type === 'income'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-zinc-950 dark:text-zinc-100'
                  }`}
                >
                  {formatCurrency(
                    flag.record.type === 'income' ? flag.record.amount : -flag.record.amount,
                    { signed: true }
                  )}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 text-xs text-zinc-500 dark:text-zinc-400">
                <span className="truncate">{flag.record.notes || 'No memo recorded'}</span>
                <span className="tabular-figure shrink-0">{formatShortDate(flag.record.date)}</span>
              </div>
            </div>
          )}

          {/* Forensic explanation */}
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Gemini audit finding
            </p>
            <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
              {flag.explanation}
            </p>
          </div>

          {/* Recommended compliance action */}
          {flag.recommendedAction && (
            <div className="space-y-1">
              <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Recommended action
              </p>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {flag.recommendedAction}
              </p>
            </div>
          )}

          {/* Metadata strip */}
          <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
            <span>
              Trigger: {flag.triggerSource === 'auto' ? 'Automated on ledger write' : 'Manual scan'}
            </span>
            {flag.resolvedBy && (
              <span>
                {flag.status === 'acknowledged' ? 'Acknowledged' : 'Dismissed'} by {flag.resolvedBy}
              </span>
            )}
          </div>

          {/* Triage actions */}
          {onUpdateStatus && (
            <div className="pt-2 flex flex-wrap items-center justify-end gap-2">
              {flag.status === 'open' ? (
                <>
                  <button
                    type="button"
                    disabled={updating}
                    onClick={() => onUpdateStatus(flag._id, 'dismissed')}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-md disabled:opacity-50"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>Dismiss false positive</span>
                  </button>
                  <button
                    type="button"
                    disabled={updating}
                    onClick={() => onUpdateStatus(flag._id, 'acknowledged')}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-medium text-white dark:text-zinc-950 bg-zinc-950 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white rounded-md disabled:opacity-50"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Acknowledge & review</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  disabled={updating}
                  onClick={() => onUpdateStatus(flag._id, 'open')}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-md disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reopen discrepancy</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
