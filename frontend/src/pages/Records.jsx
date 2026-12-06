import { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { Plus, Search, Pencil, Trash2, X, Download, ScanText, Upload, RefreshCw } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatShortDate } from '../utils/finance';
import { DiscrepancyBadge, DiscrepancyDetailModal } from '../components/DiscrepancyBadge';

const EMPTY_FORM = () => ({
  amount: '',
  type: 'expense',
  category: '',
  notes: '',
  date: new Date().toISOString().split('T')[0],
});

const TYPE_TABS = [
  { key: '', label: 'All' },
  { key: 'income', label: 'Income' },
  { key: 'expense', label: 'Expense' },
];

const SORT_OPTIONS = [
  { value: 'date:desc', label: 'Date: Newest' },
  { value: 'date:asc', label: 'Date: Oldest' },
  { value: 'amount:desc', label: 'Amount: High to low' },
  { value: 'amount:asc', label: 'Amount: Low to high' },
];

const CONFIDENCE_TEXT = {
  high: 'text-emerald-700 dark:text-emerald-400',
  medium: 'text-amber-700 dark:text-amber-400',
  low: 'text-red-600 dark:text-red-400',
};

export default function Records() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [exporting, setExporting] = useState(false);

  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [typeFilter, setTypeFilter] = useState('');
  const [categoryInput, setCategoryInput] = useState('');
  const [debouncedCategory, setDebouncedCategory] = useState('');
  const [sortValue, setSortValue] = useState('date:desc');

  const [modalMode, setModalMode] = useState(null); // 'create' | 'edit' | null
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [modalError, setModalError] = useState('');
  const [saving, setSaving] = useState(false);

  // AI Smart Capture state (human-in-the-loop prefill)
  const [smartCaptureOpen, setSmartCaptureOpen] = useState(false);
  const [captureText, setCaptureText] = useState('');
  const [receiptFile, setReceiptFile] = useState(null); // { name, mimeType, base64 }
  const [parsingAi, setParsingAi] = useState(false);
  const [aiExtraction, setAiExtraction] = useState(null); // { confidence, rationale }
  const fileInputRef = useRef(null);

  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  // Automated Gemini discrepancy flags indexed by recordId
  const [auditFlags, setAuditFlags] = useState([]);
  const [activeFlag, setActiveFlag] = useState(null);
  const [updatingFlag, setUpdatingFlag] = useState(false);

  const fetchAuditFlags = useCallback(async () => {
    try {
      const res = await api.get('/audit/anomalies');
      if (res.data && Array.isArray(res.data.flags)) {
        setAuditFlags(res.data.flags);
      }
    } catch {
      // Non-fatal
    }
  }, []);

  const flagsByRecordId = useMemo(() => {
    const map = new Map();
    for (const flag of auditFlags) {
      if (!flag.recordId || flag.status === 'dismissed') continue;
      if (!map.has(flag.recordId)) {
        map.set(flag.recordId, flag);
      }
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
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to update discrepancy status.');
    } finally {
      setUpdatingFlag(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      setDebouncedCategory(categoryInput.trim());
    }, 220);
    return () => clearTimeout(timer);
  }, [categoryInput]);

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const [sortBy, sortOrder] = sortValue.split(':');
      const params = new URLSearchParams();
      params.append('page', String(page));
      params.append('limit', '10');
      params.append('sortBy', sortBy);
      params.append('sortOrder', sortOrder);
      if (typeFilter) params.append('type', typeFilter);
      if (debouncedCategory) params.append('category', debouncedCategory);

      const res = await api.get(`/records?${params.toString()}`);
      setRecords(Array.isArray(res.data) ? res.data : []);
      if (res.meta) setMeta(res.meta);
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to load financial records.');
    } finally {
      setLoading(false);
    }
  }, [page, typeFilter, debouncedCategory, sortValue]);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  useEffect(() => {
    fetchAuditFlags();
  }, [fetchAuditFlags]);

  useEffect(() => {
    if (!modalMode) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalMode]);

  const resetSmartCapture = () => {
    setCaptureText('');
    setReceiptFile(null);
    setAiExtraction(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const openCreateModal = (withSmartCapture = false) => {
    setFormData(EMPTY_FORM());
    setEditingId(null);
    setModalError('');
    resetSmartCapture();
    setSmartCaptureOpen(withSmartCapture);
    setModalMode('create');
  };

  const openEditModal = (record) => {
    const isoDate = record.date
      ? new Date(record.date).toISOString().split('T')[0]
      : new Date().toISOString().split('T')[0];
    setFormData({
      amount: String(record.amount ?? ''),
      type: record.type || 'expense',
      category: record.category || '',
      notes: record.notes || '',
      date: isoDate,
    });
    setEditingId(record._id);
    setModalError('');
    resetSmartCapture();
    setSmartCaptureOpen(false);
    setModalMode('edit');
  };

  const closeModal = () => {
    setModalMode(null);
    setEditingId(null);
    setModalError('');
    resetSmartCapture();
    setSmartCaptureOpen(false);
  };

  const handleReceiptFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setModalError('Unsupported image format. Please attach a PNG, JPG, or WebP receipt.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setModalError('Receipt image must be smaller than 4 MB.');
      return;
    }
    setModalError('');
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      setReceiptFile({ name: file.name, mimeType: file.type, base64 });
    };
    reader.readAsDataURL(file);
  };

  const handleParseSmartCapture = async () => {
    if (!captureText.trim() && !receiptFile) {
      setModalError('Enter a transaction note or attach a receipt image to extract.');
      return;
    }
    setModalError('');
    setParsingAi(true);
    try {
      const payload = {};
      if (captureText.trim()) payload.text = captureText.trim();
      if (receiptFile) {
        payload.imageBase64 = receiptFile.base64;
        payload.mimeType = receiptFile.mimeType;
      }
      const res = await api.post('/ai/parse-entry', payload);
      const draft = res.data;
      if (draft) {
        setFormData({
          amount: draft.amount > 0 ? String(draft.amount) : '',
          type: draft.type === 'income' ? 'income' : 'expense',
          category: draft.category || '',
          date: draft.date || new Date().toISOString().split('T')[0],
          notes: draft.notes || '',
        });
        setAiExtraction({
          confidence: draft.confidence || 'medium',
          rationale: draft.rationale || '',
        });
      }
    } catch (err) {
      setModalError(err?.message || 'Unable to parse transaction with AI.');
    } finally {
      setParsingAi(false);
    }
  };

  const handleExportCsv = async () => {
    setExporting(true);
    setErrorMsg('');
    try {
      const [sortBy, sortOrder] = sortValue.split(':');
      const params = new URLSearchParams();
      params.append('sortBy', sortBy);
      params.append('sortOrder', sortOrder);
      if (typeFilter) params.append('type', typeFilter);
      if (debouncedCategory) params.append('category', debouncedCategory);

      const blob = await api.get(`/records/export?${params.toString()}`, {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'findash-records.csv';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to export CSV.');
    } finally {
      setExporting(false);
    }
  };

  const handleSaveRecord = async (e) => {
    e.preventDefault();
    setModalError('');
    setSaving(true);
    try {
      const payload = {
        amount: Number(formData.amount),
        type: formData.type,
        category: formData.category.trim(),
        notes: formData.notes.trim(),
        date: new Date(`${formData.date}T12:00:00.000Z`).toISOString(),
      };

      if (modalMode === 'edit' && editingId) {
        await api.patch(`/records/${editingId}`, payload);
      } else {
        await api.post('/records', payload);
      }

      closeModal();
      fetchRecords();
      setTimeout(() => {
        fetchAuditFlags();
      }, 2200);
    } catch (err) {
      const firstIssue = Array.isArray(err?.errors) && err.errors[0]?.message;
      setModalError(firstIssue || err?.message || 'Unable to save record.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async (id) => {
    setDeletingId(id);
    setErrorMsg('');
    try {
      await api.delete(`/records/${id}`);
      setConfirmDeleteId(null);
      fetchRecords();
    } catch (err) {
      setErrorMsg(err?.message || 'Error deleting record.');
    } finally {
      setDeletingId(null);
    }
  };

  const rangeStart = meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1;
  const rangeEnd = Math.min(meta.page * meta.limit, meta.total);

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-8 py-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
            Financial Records
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Search, filter, export, and audit every income and expense entry in the ledger.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={exporting}
            className="inline-flex items-center justify-center gap-2 h-10 px-3.5 text-sm font-medium text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-md whitespace-nowrap disabled:opacity-50 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{exporting ? 'Exporting...' : 'Export CSV'}</span>
          </button>

          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => openCreateModal(true)}
                className="inline-flex items-center justify-center gap-2 h-10 px-3.5 text-sm font-medium text-zinc-900 dark:text-zinc-100 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-md whitespace-nowrap transition-colors cursor-pointer"
              >
                <ScanText className="w-4 h-4" />
                <span>Smart capture</span>
              </button>

              <button
                type="button"
                onClick={() => openCreateModal(false)}
                className="inline-flex items-center justify-center gap-2 h-10 px-4 text-sm font-medium text-white dark:text-zinc-950 bg-zinc-950 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white rounded-md whitespace-nowrap transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>New record</span>
              </button>
            </>
          )}
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="px-4 py-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 rounded-lg text-sm"
        >
          {errorMsg}
        </div>
      )}

      {/* Filter & Sort Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Filter by type"
            className="inline-flex items-center p-1 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md"
          >
            {TYPE_TABS.map((tab) => (
              <button
                key={tab.label}
                type="button"
                onClick={() => {
                  setPage(1);
                  setTypeFilter(tab.key);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap transition-colors cursor-pointer ${
                  typeFilter === tab.key
                    ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              aria-hidden="true"
              className="w-4 h-4 text-zinc-400 dark:text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <label htmlFor="filter-category" className="sr-only">
              Search category
            </label>
            <input
              id="filter-category"
              type="text"
              placeholder="Filter by category..."
              value={categoryInput}
              onChange={(e) => setCategoryInput(e.target.value)}
              className="w-full h-9 pl-9 pr-8 text-sm bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md text-zinc-950 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-zinc-950 dark:focus:border-zinc-500"
            />
            {categoryInput && (
              <button
                type="button"
                aria-label="Clear category filter"
                onClick={() => setCategoryInput('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-zinc-400 dark:text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto">
          <label htmlFor="sort-records" className="text-xs text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
            Sort
          </label>
          <select
            id="sort-records"
            value={sortValue}
            onChange={(e) => {
              setPage(1);
              setSortValue(e.target.value);
            }}
            className="h-9 px-3 text-xs font-medium bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md text-zinc-800 dark:text-zinc-200 focus:outline-none focus:border-zinc-950 dark:focus:border-zinc-500 cursor-pointer"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4, 5].map((n) => (
              <div key={n} className="h-10 bg-zinc-100 dark:bg-zinc-800 rounded animate-pulse" />
            ))}
          </div>
        ) : records.length === 0 ? (
          <div className="px-6 py-16 text-center space-y-3">
            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
              No matching records found
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-sm mx-auto">
              {typeFilter || debouncedCategory
                ? 'Try clearing your active filters to see all entries in the ledger.'
                : 'Start by logging your first income or expense entry.'}
            </p>
            {isAdmin && !typeFilter && !debouncedCategory && (
              <button
                type="button"
                onClick={() => openCreateModal(false)}
                className="inline-flex items-center gap-2 h-9 px-4 text-xs font-medium text-white dark:text-zinc-950 bg-zinc-950 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white rounded-md"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Log first record</span>
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/50 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    <th className="py-2.5 px-6">Date</th>
                    <th className="py-2.5 px-6">Category</th>
                    <th className="py-2.5 px-6">Type</th>
                    <th className="py-2.5 px-6">Notes</th>
                    <th className="py-2.5 px-6">Recorded by</th>
                    <th className="py-2.5 px-6 text-right">Amount</th>
                    {isAdmin && <th className="py-2.5 px-6 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70 text-sm">
                  {records.map((record) => {
                    const isIncome = record.type === 'income';
                    const signedAmount = isIncome ? record.amount : -record.amount;
                    const creatorName =
                      typeof record.createdBy === 'object' && record.createdBy?.name
                        ? record.createdBy.name
                        : '—';

                    const rowFlag = flagsByRecordId.get(String(record._id));

                    return (
                      <tr
                        key={record._id}
                        className={
                          rowFlag && rowFlag.status === 'open'
                            ? 'bg-red-50/30 dark:bg-red-950/25 hover:bg-red-50/50 dark:hover:bg-red-950/40'
                            : 'hover:bg-zinc-50/80 dark:hover:bg-zinc-800/50'
                        }
                      >
                        <td className="py-3 px-6 text-xs text-zinc-500 dark:text-zinc-400 tabular-figure whitespace-nowrap">
                          {formatShortDate(record.date)}
                        </td>
                        <td className="py-3 px-6 font-medium text-zinc-950 dark:text-zinc-100 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span>{record.category}</span>
                            {rowFlag && (
                              <DiscrepancyBadge
                                flag={rowFlag}
                                compact
                                onClick={setActiveFlag}
                              />
                            )}
                          </div>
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
                        <td className="py-3 px-6 text-zinc-500 dark:text-zinc-400 truncate max-w-[220px]">
                          {record.notes || '—'}
                        </td>
                        <td className="py-3 px-6 text-xs text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
                          {creatorName}
                        </td>
                        <td
                          className={`py-3 px-6 text-right font-medium tabular-figure whitespace-nowrap ${
                            isIncome
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-zinc-950 dark:text-zinc-100'
                          }`}
                        >
                          {formatCurrency(signedAmount, { signed: true })}
                        </td>
                        {isAdmin && (
                          <td className="py-3 px-6 text-right whitespace-nowrap">
                            {confirmDeleteId === record._id ? (
                              <div className="inline-flex items-center gap-2 text-xs">
                                <button
                                  type="button"
                                  disabled={deletingId === record._id}
                                  onClick={() => handleConfirmDelete(record._id)}
                                  className="font-medium text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 disabled:opacity-50"
                                >
                                  {deletingId === record._id ? 'Deleting...' : 'Confirm'}
                                </button>
                                <span className="text-zinc-300 dark:text-zinc-700" aria-hidden="true">·</span>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  aria-label={`Edit ${record.category}`}
                                  onClick={() => openEditModal(record)}
                                  className="p-1.5 text-zinc-400 dark:text-zinc-500 hover:text-zinc-950 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Delete ${record.category}`}
                                  onClick={() => setConfirmDeleteId(record._id)}
                                  className="p-1.5 text-zinc-400 dark:text-zinc-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className="px-6 py-3.5 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-4 text-xs text-zinc-500 dark:text-zinc-400">
              <span className="tabular-figure">
                Showing {rangeStart}–{rangeEnd} of {meta.total} records
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={meta.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="h-8 px-3 font-medium text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-40 disabled:pointer-events-none"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={meta.page >= meta.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="h-8 px-3 font-medium text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-40 disabled:pointer-events-none"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Create / Edit Record Modal */}
      {modalMode && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="record-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/45 dark:bg-black/70"
        >
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg max-w-lg w-full shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between shrink-0">
              <h2
                id="record-modal-title"
                className="text-base font-semibold text-zinc-950 dark:text-zinc-50"
              >
                {modalMode === 'edit' ? 'Edit financial record' : 'New financial record'}
              </h2>
              <div className="flex items-center gap-2">
                {modalMode === 'create' && (
                  <button
                    type="button"
                    onClick={() => setSmartCaptureOpen((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 h-7 px-2.5 text-xs font-medium rounded border transition-colors ${
                      smartCaptureOpen
                        ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-950 dark:text-white border-zinc-300 dark:border-zinc-700'
                        : 'bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 hover:text-zinc-950 dark:hover:text-white'
                    }`}
                  >
                    <ScanText className="w-3.5 h-3.5" />
                    <span>Smart capture</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={closeModal}
                  aria-label="Close dialog"
                  className="p-1 text-zinc-400 dark:text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 rounded"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveRecord} className="p-6 space-y-4 overflow-y-auto">
              {modalError && (
                <div
                  role="alert"
                  className="px-3 py-2 text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-md"
                >
                  {modalError}
                </div>
              )}

              {modalMode === 'create' && smartCaptureOpen && (
                <div className="p-4 bg-zinc-50 dark:bg-zinc-950/70 border border-zinc-200 dark:border-zinc-800 rounded-md space-y-3">
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-zinc-950 dark:text-zinc-100">
                      Extract from note or receipt
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      Paste an invoice line or attach a receipt image. AI pre-fills the fields below for your review.
                    </p>
                  </div>

                  <textarea
                    rows={2}
                    value={captureText}
                    onChange={(e) => setCaptureText(e.target.value)}
                    placeholder='e.g. "Paid AWS $320 on Dec 14 for EC2 production hosting"'
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-md text-zinc-950 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-zinc-950 dark:focus:border-zinc-400"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleReceiptFileChange}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>{receiptFile ? 'Change receipt' : 'Attach receipt'}</span>
                      </button>
                      {receiptFile && (
                        <span className="inline-flex items-center gap-1 text-xs text-zinc-600 dark:text-zinc-400 truncate max-w-[160px]">
                          <span className="truncate">{receiptFile.name}</span>
                          <button
                            type="button"
                            aria-label="Remove receipt"
                            onClick={() => {
                              setReceiptFile(null);
                              if (fileInputRef.current) fileInputRef.current.value = '';
                            }}
                            className="text-zinc-400 dark:text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={parsingAi}
                      onClick={handleParseSmartCapture}
                      className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium text-white dark:text-zinc-950 bg-zinc-950 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white rounded disabled:opacity-50 whitespace-nowrap"
                    >
                      {parsingAi ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <ScanText className="w-3.5 h-3.5" />
                      )}
                      <span>{parsingAi ? 'Extracting...' : 'Extract fields'}</span>
                    </button>
                  </div>

                  {aiExtraction && (
                    <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 text-xs space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-zinc-700 dark:text-zinc-300">
                          Draft extracted — verify before saving
                        </span>
                        <span
                          className={`font-medium capitalize ${
                            CONFIDENCE_TEXT[aiExtraction.confidence] || 'text-zinc-600 dark:text-zinc-400'
                          }`}
                        >
                          {aiExtraction.confidence} confidence
                        </span>
                      </div>
                      {aiExtraction.rationale && (
                        <p className="text-zinc-500 dark:text-zinc-400">{aiExtraction.rationale}</p>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="record-type"
                    className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                  >
                    Type
                  </label>
                  <select
                    id="record-type"
                    required
                    value={formData.type}
                    onChange={(e) => setFormData((prev) => ({ ...prev, type: e.target.value }))}
                    className="w-full h-10 px-3 text-sm bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-md text-zinc-950 dark:text-zinc-100 focus:outline-none focus:border-zinc-950 dark:focus:border-zinc-400"
                  >
                    <option value="expense">Expense</option>
                    <option value="income">Income</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="record-date"
                    className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                  >
                    Date
                  </label>
                  <input
                    id="record-date"
                    type="date"
                    required
                    value={formData.date}
                    onChange={(e) => setFormData((prev) => ({ ...prev, date: e.target.value }))}
                    className="w-full h-10 px-3 text-sm tabular-figure bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-md text-zinc-950 dark:text-zinc-100 focus:outline-none focus:border-zinc-950 dark:focus:border-zinc-400"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="record-amount"
                  className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Amount (USD)
                </label>
                <div className="relative">
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-0 left-0 pl-3 flex items-center text-sm text-zinc-400 dark:text-zinc-500 pointer-events-none"
                  >
                    $
                  </span>
                  <input
                    id="record-amount"
                    type="number"
                    required
                    min="0.01"
                    step="0.01"
                    value={formData.amount}
                    onChange={(e) => setFormData((prev) => ({ ...prev, amount: e.target.value }))}
                    className="w-full h-10 pl-7 pr-3 text-sm tabular-figure bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-md text-zinc-950 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-zinc-950 dark:focus:border-zinc-400"
                    placeholder="0.00"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="record-category"
                  className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Category
                </label>
                <input
                  id="record-category"
                  type="text"
                  required
                  value={formData.category}
                  onChange={(e) => setFormData((prev) => ({ ...prev, category: e.target.value }))}
                  className="w-full h-10 px-3 text-sm bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-md text-zinc-950 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-zinc-950 dark:focus:border-zinc-400"
                  placeholder="e.g. Payroll, Software, Rent"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="record-notes"
                  className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Notes
                </label>
                <textarea
                  id="record-notes"
                  rows={2}
                  maxLength={500}
                  value={formData.notes}
                  onChange={(e) => setFormData((prev) => ({ ...prev, notes: e.target.value }))}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-md text-zinc-950 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-zinc-950 dark:focus:border-zinc-400"
                  placeholder="Optional reference or memo"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="h-9 px-4 text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md hover:bg-zinc-50 dark:hover:bg-zinc-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-9 px-4 text-xs font-medium text-white dark:text-zinc-950 bg-zinc-950 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white rounded-md disabled:opacity-50"
                >
                  {saving
                    ? 'Saving...'
                    : modalMode === 'edit'
                    ? 'Save changes'
                    : 'Create record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <DiscrepancyDetailModal
        flag={activeFlag}
        onClose={() => setActiveFlag(null)}
        onUpdateStatus={handleUpdateFlagStatus}
        updating={updatingFlag}
      />
    </div>
  );
}
