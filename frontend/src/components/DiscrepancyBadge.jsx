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
    container: 'bg-red-50 text-red-800 border-red-200 hover:bg-red-100/80',
    divider: 'bg-red-200',
    emblemStroke: '#B91C1C',
    label: 'High risk',
  },
  medium: {
    container: 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100/80',
    divider: 'bg-amber-200',
    emblemStroke: '#B45309',
    label: 'Review',
  },
  low: {
    container: 'bg-zinc-100 text-zinc-700 border-zinc-200 hover:bg-zinc-200/70',
    divider: 'bg-zinc-300',
    emblemStroke: '#52525B',
    label: 'Notice',
  },
};

function DiscrepancyEmblem({ stroke = '#B91C1C', className = 'w-3.5 h-3.5' }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path
        d="M5.2 1.75h5.6l3.45 3.45v5.6l-3.45 3.45H5.2L1.75 10.8V5.2L5.2 1.75Z"
        stroke={stroke}
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      <path
        d="M8 5v3.5M8 10.9h.01"
        stroke={stroke}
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
        container: 'bg-zinc-50 text-zinc-500 border-zinc-200 hover:bg-zinc-100',
        divider: 'bg-zinc-200',
        emblemStroke: '#71717A',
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
      <DiscrepancyEmblem stroke={style.emblemStroke} className="w-3 h-3" />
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

  const style = BADGE_STYLES[flag.severity] || BADGE_STYLES.medium;
  const patternLabel = PATTERN_LABELS[flag.patternType] || 'Discrepancy';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="discrepancy-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/45"
      onClick={onClose}
    >
      <div
        className="bg-white border border-zinc-200 rounded-lg max-w-lg w-full shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-zinc-200 flex items-start justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <DiscrepancyBadge flag={flag} compact />
              <span className="text-xs text-zinc-500">{patternLabel}</span>
            </div>
            <h2
              id="discrepancy-modal-title"
              className="text-base font-semibold text-zinc-950 leading-snug"
            >
              {flag.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close discrepancy details"
            className="p-1 text-zinc-400 hover:text-zinc-900 rounded shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Risk score gauge */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-zinc-600">Forensic risk score</span>
              <span className="tabular-figure font-semibold text-zinc-950">
                {flag.riskScore} / 100
              </span>
            </div>
            <div className="h-1.5 w-full bg-zinc-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  flag.severity === 'high'
                    ? 'bg-red-600'
                    : flag.severity === 'medium'
                    ? 'bg-amber-600'
                    : 'bg-zinc-500'
                }`}
                style={{ width: `${Math.min(Math.max(flag.riskScore || 0, 4), 100)}%` }}
              />
            </div>
          </div>

          {/* Linked transaction context */}
          {flag.record && (
            <div className="p-3.5 bg-zinc-50 border border-zinc-200 rounded-md space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                Flagged transaction
              </p>
              <div className="flex items-baseline justify-between gap-4 text-sm">
                <span className="font-medium text-zinc-950">{flag.record.category}</span>
                <span
                  className={`font-semibold tabular-figure ${
                    flag.record.type === 'income' ? 'text-emerald-700' : 'text-zinc-950'
                  }`}
                >
                  {formatCurrency(
                    flag.record.type === 'income' ? flag.record.amount : -flag.record.amount,
                    { signed: true }
                  )}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 text-xs text-zinc-500">
                <span className="truncate">{flag.record.notes || 'No memo recorded'}</span>
                <span className="tabular-figure shrink-0">{formatShortDate(flag.record.date)}</span>
              </div>
            </div>
          )}

          {/* Forensic explanation */}
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-zinc-700">Gemini audit finding</p>
            <p className="text-sm text-zinc-700 leading-relaxed">{flag.explanation}</p>
          </div>

          {/* Recommended compliance action */}
          {flag.recommendedAction && (
            <div className="space-y-1">
              <p className="text-xs font-semibold text-zinc-700">Recommended action</p>
              <p className="text-xs text-zinc-600 leading-relaxed">{flag.recommendedAction}</p>
            </div>
          )}

          {/* Metadata strip */}
          <div className="pt-3 border-t border-zinc-100 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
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
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 hover:bg-zinc-50 rounded-md disabled:opacity-50"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>Dismiss false positive</span>
                  </button>
                  <button
                    type="button"
                    disabled={updating}
                    onClick={() => onUpdateStatus(flag._id, 'acknowledged')}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-medium text-white bg-zinc-950 hover:bg-zinc-800 rounded-md disabled:opacity-50"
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
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 hover:bg-zinc-50 rounded-md disabled:opacity-50"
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
