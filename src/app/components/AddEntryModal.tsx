import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ENTRY_FORM_BASE_SCALE, ENTRY_FORM_MODAL_BASE_WIDTH_PX, POEntry, PREntry, useApp } from '../context/AppContext';
import { formatAmountFromNumber, formatAmountTyping, parseAmountString } from '../utils/amountInput';
import { DatePicker } from './ui/date-picker';
import { TimePicker } from './ui/time-picker';
import { ThemedSelect } from './ui/themed-select';
import {
  loadLastPoEntry,
  loadLastPrEntry,
  loadPoPrDraft,
  loadPrDocDraft,
  saveLastPoEntry,
  saveLastPrEntry,
  savePoPrDraft,
  savePrDocDraft,
} from '../utils/lastEntryMemory';
import { X } from 'lucide-react';

type EntryType = 'PR' | 'PO';

interface Props {
  type: EntryType;
  editData: PREntry | POEntry | null;
  onClose: () => void;
  isDark: boolean;
}

function getCurrentMonthYear() {
  const now = new Date();
  return { month: now.getMonth() + 1, year: now.getFullYear() };
}

function buildPRDocNo(year: number, month: number, seq: string): string {
  return `${year}-${String(month).padStart(2, '0')}-${seq.padStart(3, '0')}`;
}

function splitDocNo(value: string | null | undefined, fallbackYear: number, fallbackMonth: number) {
  const m = (value ?? '').trim().match(/^(\d{4})-(\d{2})-(\d{3})$/);
  if (!m) {
    return {
      year: String(fallbackYear),
      month: String(fallbackMonth).padStart(2, '0'),
      seq: '001',
    };
  }
  return { year: m[1], month: m[2], seq: m[3] };
}

/** PO Purchase Request No. is seq digits only; map saved full YYYY-MM-NNN down to the last segment for editing. */
function parsePoPrSeqForInput(value: string | null | undefined): string {
  const raw = (value ?? '').trim();
  const m = raw.match(/^(\d{4})-(\d{2})-(\d{3})$/);
  if (m) return m[3];
  return raw.replace(/\D/g, '').slice(0, 3);
}

function suggestNextPoSeq(currentDigits: string): string {
  const s = (currentDigits.replace(/\D/g, '').slice(0, 3) || '0').padStart(3, '0');
  const n = Number(s);
  const next = Number.isFinite(n) ? Math.min(999, Math.max(0, n) + 1) : 1;
  return String(next).padStart(3, '0');
}

function nextPartsFromFields(year: string, month: string, seq: string, fallbackYear: number, fallbackMonth: number) {
  const y = (year || String(fallbackYear)).replace(/\D/g, '').slice(0, 4);
  const m = (month || String(fallbackMonth).padStart(2, '0')).replace(/\D/g, '').slice(0, 2).padStart(2, '0');
  const s = (seq || '000').replace(/\D/g, '').slice(0, 3);
  const n = Number(s);
  const next = Number.isFinite(n) ? Math.min(999, Math.max(0, n) + 1) : 1;
  return { year: y, month: m, seq: String(next).padStart(3, '0') };
}

export function AddEntryModal({ type, editData, onClose, isDark }: Props) {
  const { offices, addPR, updatePR, addPO, updatePO, entryFormScale } = useApp();
  const isEdit = Boolean(editData);
  const defaults = getCurrentMonthYear();

  const [lastPrSnapshot] = useState(() => (type === 'PR' && !editData ? loadLastPrEntry() : null));
  const [lastPoSnapshot] = useState(() => (type === 'PO' && !editData ? loadLastPoEntry() : null));

  const [amount, setAmount] = useState<string>(() => {
    if (editData?.amount != null && Number.isFinite(Number(editData.amount))) {
      return formatAmountFromNumber(Number(editData.amount));
    }
    if (type === 'PR' && !editData) {
      const last = loadLastPrEntry();
      if (last) {
        const num = Number(last.amount);
        if (Number.isFinite(num) && num > 0) return formatAmountFromNumber(num);
      }
    }
    if (type === 'PO' && !editData) {
      const last = loadLastPoEntry();
      if (last) {
        const num = Number(last.amount);
        if (Number.isFinite(num) && num > 0) return formatAmountFromNumber(num);
      }
    }
    return '';
  });
  const [endUser, setEndUser] = useState<string>(() => {
    if (editData?.endUser) return editData.endUser;
    if (type === 'PR' && !editData) {
      const last = loadLastPrEntry();
      if (last?.endUser) return last.endUser;
    }
    if (type === 'PO' && !editData) {
      const last = loadLastPoEntry();
      if (last?.endUser) return last.endUser;
    }
    return offices[0] ?? '';
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const existingCreatedAt = editData?.createdAt ? new Date(editData.createdAt) : new Date();
  const [dateRecorded, setDateRecorded] = useState<string>(() => {
    if (editData?.createdAt) return new Date(editData.createdAt).toISOString().slice(0, 10);
    if (type === 'PR' && !editData) {
      const last = loadLastPrEntry();
      if (last?.dateRecorded) return last.dateRecorded;
    }
    if (type === 'PO' && !editData) {
      const last = loadLastPoEntry();
      if (last?.dateRecorded) return last.dateRecorded;
    }
    return existingCreatedAt.toISOString().slice(0, 10);
  });
  const [timeRecorded, setTimeRecorded] = useState<string>(() => {
    if (editData?.createdAt) {
      const d = new Date(editData.createdAt);
      return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    }
    if (type === 'PR' && !editData) {
      const last = loadLastPrEntry();
      if (last?.timeRecorded) return last.timeRecorded;
    }
    if (type === 'PO' && !editData) {
      const last = loadLastPoEntry();
      if (last?.timeRecorded) return last.timeRecorded;
    }
    return `${String(existingCreatedAt.getHours()).padStart(2, '0')}:${String(existingCreatedAt.getMinutes()).padStart(2, '0')}`;
  });

  const initialPOParts = splitDocNo((editData as PREntry | null)?.purchaseOrderNo, defaults.year, defaults.month);
  const initialPRParts = splitDocNo((editData as PREntry | null)?.purchaseRequestNo, defaults.year, defaults.month);
  const prDocDraft = type === 'PR' && !editData ? loadPrDocDraft() : null;
  const poPartsInitial =
    type === 'PR' && !editData && prDocDraft?.purchaseOrderNo?.trim()
      ? splitDocNo(prDocDraft.purchaseOrderNo, defaults.year, defaults.month)
      : type === 'PR' && !editData && lastPrSnapshot?.purchaseOrderNo
        ? splitDocNo(lastPrSnapshot.purchaseOrderNo, defaults.year, defaults.month)
        : initialPOParts;
  const prPartsInitial =
    type === 'PR' && !editData && prDocDraft?.purchaseRequestNo?.trim()
      ? splitDocNo(prDocDraft.purchaseRequestNo, defaults.year, defaults.month)
      : type === 'PR' && !editData && lastPrSnapshot?.purchaseRequestNo
        ? splitDocNo(lastPrSnapshot.purchaseRequestNo, defaults.year, defaults.month)
        : initialPRParts;

  const prPoPlaceholder = useMemo(
    () =>
      lastPrSnapshot?.purchaseOrderNo
        ? splitDocNo(lastPrSnapshot.purchaseOrderNo, defaults.year, defaults.month)
        : { year: String(defaults.year), month: String(defaults.month).padStart(2, '0'), seq: '001' },
    [lastPrSnapshot, defaults.year, defaults.month],
  );
  const prPrPlaceholder = useMemo(
    () =>
      lastPrSnapshot?.purchaseRequestNo
        ? splitDocNo(lastPrSnapshot.purchaseRequestNo, defaults.year, defaults.month)
        : { year: String(defaults.year), month: String(defaults.month).padStart(2, '0'), seq: '001' },
    [lastPrSnapshot, defaults.year, defaults.month],
  );

  const [poYearPart, setPoYearPart] = useState<string>(poPartsInitial.year);
  const [poMonthPart, setPoMonthPart] = useState<string>(poPartsInitial.month);
  const [poSeqPart, setPoSeqPart] = useState<string>(poPartsInitial.seq);
  const [prYearPart, setPrYearPart] = useState<string>(prPartsInitial.year);
  const [prMonthPart, setPrMonthPart] = useState<string>(prPartsInitial.month);
  const [prSeqPart, setPrSeqPart] = useState<string>(prPartsInitial.seq);

  const initialPoPrSeq = (() => {
    if (type !== 'PO') return '';
    if (editData) return parsePoPrSeqForInput((editData as POEntry).purchaseRequestNo);
    const poPrDraft = loadPoPrDraft();
    if (poPrDraft?.purchaseRequestNo?.trim()) return parsePoPrSeqForInput(poPrDraft.purchaseRequestNo);
    if (lastPoSnapshot?.purchaseRequestNo?.trim()) return parsePoPrSeqForInput(lastPoSnapshot.purchaseRequestNo);
    return '';
  })();
  const [poPurchaseRequestSeq, setPoPurchaseRequestSeq] = useState<string>(initialPoPrSeq);
  const [remarks, setRemarks] = useState<string>(() => {
    if (type === 'PR' && editData) return (editData as PREntry | null)?.remarks ?? '';
    if (type === 'PR' && !editData) {
      const last = loadLastPrEntry();
      if (last?.remarks != null) return last.remarks;
    }
    return '';
  });
  const [description, setDescription] = useState<string>(() => {
    if (type === 'PO' && editData) return (editData as POEntry | null)?.description ?? '';
    if (type === 'PO' && !editData && lastPoSnapshot) return lastPoSnapshot.description;
    return '';
  });
  const [activity, setActivity] = useState<string>(() => {
    if (type === 'PO' && editData) return (editData as POEntry | null)?.activity ?? '';
    if (type === 'PO' && !editData && lastPoSnapshot) return lastPoSnapshot.activity;
    return '';
  });

  const suggestedPO = nextPartsFromFields(poYearPart, poMonthPart, poSeqPart, defaults.year, defaults.month);
  const suggestedPR = nextPartsFromFields(prYearPart, prMonthPart, prSeqPart, defaults.year, defaults.month);
  const suggestedPoPrSeq = useMemo(
    () => suggestNextPoSeq(poPurchaseRequestSeq),
    [poPurchaseRequestSeq],
  );

  const poPrSeqPlaceholder = useMemo(
    () => (lastPoSnapshot?.purchaseRequestNo ? parsePoPrSeqForInput(lastPoSnapshot.purchaseRequestNo) : '001') || '001',
    [lastPoSnapshot],
  );

  useEffect(() => {
    if (type !== 'PR' || isEdit) return;
    const t = window.setTimeout(() => {
      savePrDocDraft({
        purchaseOrderNo: buildPRDocNo(Number(poYearPart) || defaults.year, Number(poMonthPart) || defaults.month, poSeqPart),
        purchaseRequestNo: buildPRDocNo(Number(prYearPart) || defaults.year, Number(prMonthPart) || defaults.month, prSeqPart),
      });
    }, 400);
    return () => window.clearTimeout(t);
  }, [
    type,
    isEdit,
    poYearPart,
    poMonthPart,
    poSeqPart,
    prYearPart,
    prMonthPart,
    prSeqPart,
    defaults.year,
    defaults.month,
  ]);

  useEffect(() => {
    if (type !== 'PO' || isEdit) return;
    const t = window.setTimeout(() => {
      const digits = poPurchaseRequestSeq.replace(/\D/g, '').slice(0, 3);
      savePoPrDraft({
        purchaseRequestNo: digits ? digits.padStart(3, '0').slice(-3) : '',
      });
    }, 400);
    return () => window.clearTimeout(t);
  }, [type, isEdit, poPurchaseRequestSeq]);

  const modalShell = isDark
    ? [
        'border text-slate-100',
        'bg-slate-950/40',
        'backdrop-blur-xl backdrop-saturate-150',
        'border-white/20',
        'shadow-2xl shadow-black/45',
        'ring-1 ring-inset ring-white/[0.07]',
      ].join(' ')
    : [
        'border text-gray-900',
        'bg-white/40',
        'backdrop-blur-xl backdrop-saturate-150',
        'border-gray-700/15',
        'shadow-2xl shadow-gray-900/12',
        'ring-1 ring-inset ring-black/[0.06]',
      ].join(' ');

  const modalHeaderBorder = isDark ? 'border-white/10' : 'border-gray-900/10';

  const inputClass = isDark
    ? 'bg-slate-800/55 border-slate-500/50 text-slate-100 placeholder-slate-400 backdrop-blur-sm'
    : 'bg-white/70 border-gray-300/80 text-gray-900 placeholder-gray-500 backdrop-blur-sm';

  const clearPillBtn = isDark
    ? 'rounded-lg px-2 py-1 text-[10px] font-semibold transition-colors bg-violet-500/20 text-violet-300 hover:bg-violet-500/30'
    : 'rounded-lg px-2 py-1 text-[10px] font-semibold transition-colors bg-violet-100 text-violet-700 hover:bg-violet-200';

  const textRowShell = isDark
    ? 'flex min-h-[38px] min-w-0 items-stretch overflow-hidden rounded-[10px] border border-white/15 bg-slate-900/35 backdrop-blur-md'
    : 'flex min-h-[38px] min-w-0 items-stretch overflow-hidden rounded-[10px] border border-gray-600/20 bg-white/50 backdrop-blur-sm';

  const textRowSidebar = isDark
    ? 'flex shrink-0 items-center border-l border-white/12 bg-slate-950/40 px-2 py-1 backdrop-blur-sm'
    : 'flex shrink-0 items-center border-l border-gray-400/25 bg-white/55 px-2 py-1 backdrop-blur-sm';

  const textRowInput = isDark
    ? 'min-w-0 flex-1 border-0 bg-transparent px-3 py-2 text-[12px] text-slate-100 placeholder:text-slate-500 outline-none ring-0 focus:ring-0'
    : 'min-w-0 flex-1 border-0 bg-transparent px-3 py-2 text-[12px] text-gray-900 placeholder:text-gray-500 outline-none ring-0 focus:ring-0';

  const officeOptions = useMemo(() => {
    if (endUser && !offices.includes(endUser)) return [endUser, ...offices];
    return offices;
  }, [endUser, offices]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    const parsedAmount = parseAmountString(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Amount must be greater than 0');
      return;
    }
    if (!endUser.trim()) {
      setError('End user is required');
      return;
    }

    setSaving(true);
    const createdAt = new Date(`${dateRecorded}T${timeRecorded}:00`);
    if (type === 'PR') {
      const purchaseOrderNo = buildPRDocNo(Number(poYearPart), Number(poMonthPart), poSeqPart);
      const purchaseRequestNo = buildPRDocNo(Number(prYearPart), Number(prMonthPart), prSeqPart);
      const prMonth = Number(prMonthPart);
      const prYear = Number(prYearPart);
      const prStatus: 'Pending' | 'Posted' = isEdit && editData
        ? (editData as PREntry).status
        : 'Pending';
      const payload: Omit<PREntry, 'id'> = {
        amount: parsedAmount,
        endUser,
        purchaseOrderNo,
        purchaseRequestNo,
        remarks: remarks.trim() || null,
        status: prStatus,
        month: prMonth,
        year: prYear,
        createdAt: Number.isNaN(createdAt.getTime()) ? undefined : createdAt.toISOString(),
      };
      const result = isEdit && editData
        ? await updatePR(editData.id, payload)
        : await addPR(payload);
      if (!result.ok) {
        setSaving(false);
        setError(result.message);
        return;
      }
      saveLastPrEntry({
        purchaseOrderNo,
        purchaseRequestNo,
        remarks: remarks.trim(),
        amount: String(parsedAmount),
        endUser,
        dateRecorded,
        timeRecorded,
      });
      savePrDocDraft({ purchaseOrderNo, purchaseRequestNo });
      setSaving(false);
      onClose();
      return;
    }

    const d = new Date(dateRecorded);
    const poMonth = Number.isNaN(d.getTime())
      ? (editData as POEntry | null)?.month ?? defaults.month
      : d.getMonth() + 1;
    const poYear = Number.isNaN(d.getTime())
      ? (editData as POEntry | null)?.year ?? defaults.year
      : d.getFullYear();

    const prSeqDigits = poPurchaseRequestSeq.replace(/\D/g, '').slice(0, 3);
    const purchaseRequestNoSeq = prSeqDigits === '' ? null : prSeqDigits.padStart(3, '0').slice(-3);

    const payload: Omit<POEntry, 'id'> = {
      description: description.trim(),
      activity: activity.trim(),
      amount: parsedAmount,
      endUser,
      purchaseRequestNo: purchaseRequestNoSeq,
      month: poMonth,
      year: poYear,
      createdAt: Number.isNaN(createdAt.getTime()) ? undefined : createdAt.toISOString(),
    };
    if (!payload.description || !payload.activity) {
      setSaving(false);
      setError('Description and activity are required');
      return;
    }
    const result = isEdit && editData
      ? await updatePO(editData.id, payload)
      : await addPO(payload);
    if (!result.ok) {
      setSaving(false);
      setError(result.message);
      return;
    }
    saveLastPoEntry({
      description: description.trim(),
      activity: activity.trim(),
      purchaseRequestNo: purchaseRequestNoSeq ?? '',
      amount: String(parsedAmount),
      endUser,
      dateRecorded,
      timeRecorded,
    });
    if (purchaseRequestNoSeq) savePoPrDraft({ purchaseRequestNo: purchaseRequestNoSeq });
    setSaving(false);
    onClose();
  }

  return createPortal(
    <div className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/55 p-3 backdrop-blur-md">
      <div
        className={`w-full rounded-[20px] ${modalShell}`}
        style={{
          maxWidth: ENTRY_FORM_MODAL_BASE_WIDTH_PX,
          transform: `scale(${entryFormScale * ENTRY_FORM_BASE_SCALE})`,
          transformOrigin: 'center center',
        }}
      >
        <div className={`flex items-center justify-between border-b px-4 py-3 ${modalHeaderBorder}`}>
          <h3 className="text-[22px] leading-none tracking-tight" style={{ fontWeight: 700 }}>{type === 'PR' ? (isEdit ? 'Edit PR' : 'New PR') : (isEdit ? 'Edit PO' : 'New PO')}</h3>
          <button type="button" onClick={onClose} className="p-1 rounded-md hover:bg-white/10 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
        <form
          onSubmit={(e) => { void onSubmit(e); }}
          className={`min-w-0 px-4 py-3 space-y-3 max-h-[66vh] overflow-y-auto overflow-x-hidden ${isDark ? 'scrollbar-theme-dark' : 'scrollbar-theme-light'}`}
        >
          {type === 'PR' ? (
            <>
              <div>
                <label className="text-[11px] mb-1 block text-slate-300">Purchase Order No.</label>
                <div
                  className={`flex min-h-[38px] min-w-0 items-stretch overflow-hidden rounded-[10px] border ${
                    isDark ? 'border-white/15 bg-slate-900/35 backdrop-blur-md' : 'border-gray-600/20 bg-white/50 backdrop-blur-sm'
                  }`}
                >
                  <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1 px-2 py-1.5">
                    <input
                      value={poYearPart}
                      onChange={(e) => setPoYearPart(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      className={`min-w-0 w-full rounded-md border-0 bg-transparent py-1 text-center text-[12px] font-mono outline-none ring-0 focus:ring-0 ${
                        isDark ? 'text-slate-100 placeholder:text-slate-500' : 'text-gray-900 placeholder:text-gray-500'
                      }`}
                      placeholder={prPoPlaceholder.year}
                    />
                    <span className={`shrink-0 text-[11px] ${isDark ? 'text-slate-500' : 'text-gray-400'}`}>-</span>
                    <input
                      value={poMonthPart}
                      onChange={(e) => setPoMonthPart(e.target.value.replace(/\D/g, '').slice(0, 2))}
                      className={`min-w-0 w-full rounded-md border-0 bg-transparent py-1 text-center text-[12px] font-mono outline-none ring-0 focus:ring-0 ${
                        isDark ? 'text-slate-100 placeholder:text-slate-500' : 'text-gray-900 placeholder:text-gray-500'
                      }`}
                      placeholder={prPoPlaceholder.month}
                    />
                    <span className={`shrink-0 text-[11px] ${isDark ? 'text-slate-500' : 'text-gray-400'}`}>-</span>
                    <input
                      value={poSeqPart}
                      onChange={(e) => setPoSeqPart(e.target.value.replace(/\D/g, '').slice(0, 3))}
                      className={`min-w-0 w-full rounded-md border-0 bg-transparent py-1 text-center text-[12px] font-mono outline-none ring-0 focus:ring-0 ${
                        isDark ? 'text-slate-100 placeholder:text-slate-500' : 'text-gray-900 placeholder:text-gray-500'
                      }`}
                      placeholder={prPoPlaceholder.seq}
                    />
                  </div>
                  {!isEdit && (
                    <div
                      className={`flex max-w-[min(100%,9.5rem)] shrink-0 flex-col items-stretch justify-center gap-1 border-l px-2 py-1.5 sm:max-w-none sm:flex-row sm:items-center sm:gap-2 ${
                        isDark ? 'border-white/12 bg-slate-950/40 backdrop-blur-sm' : 'border-gray-400/25 bg-white/55 backdrop-blur-sm'
                      }`}
                    >
                      <span
                        className={`text-center text-[10px] leading-tight sm:text-left ${
                          isDark ? 'text-slate-400' : 'text-gray-500'
                        }`}
                      >
                        Next
                        <span
                          className={`mt-0.5 block font-mono text-[9px] tabular-nums tracking-tight sm:mt-0 sm:ml-1 sm:inline ${
                            isDark ? 'text-slate-200' : 'text-gray-800'
                          }`}
                        >
                          {suggestedPO.year}-{suggestedPO.month}-{suggestedPO.seq}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const next = nextPartsFromFields(poYearPart, poMonthPart, poSeqPart, defaults.year, defaults.month);
                          setPoYearPart(next.year);
                          setPoMonthPart(next.month);
                          setPoSeqPart(next.seq);
                        }}
                        className={`whitespace-nowrap rounded-lg px-2 py-1 text-[10px] font-semibold transition-colors ${
                          isDark
                            ? 'bg-violet-500/20 text-violet-300 hover:bg-violet-500/30'
                            : 'bg-violet-100 text-violet-700 hover:bg-violet-200'
                        }`}
                      >
                        Use next
                      </button>
                    </div>
                  )}
                </div>
              </div>
              <div>
                <label className="text-[11px] mb-1 block text-slate-300">Remarks</label>
                <div className={textRowShell}>
                  <input
                    value={remarks}
                    onChange={(ev) => setRemarks(ev.target.value)}
                    className={textRowInput}
                    placeholder="Enter remarks..."
                  />
                  <div className={textRowSidebar}>
                    <button
                      type="button"
                      onClick={() => setRemarks('')}
                      className={`whitespace-nowrap ${clearPillBtn}`}
                      aria-label="Clear remarks"
                    >
                      Clear
                    </button>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] mb-1 block text-slate-300">Amount</label>
                  <input
                    value={amount}
                    onChange={(ev) => setAmount(formatAmountTyping(ev.target.value))}
                    className={`w-full rounded-[10px] border px-3 py-1.5 text-[12px] ${inputClass}`}
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    required
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <label className="text-[11px] mb-1 block text-slate-300">Time Recorded</label>
                  <TimePicker value={timeRecorded} onChange={setTimeRecorded} isDark={isDark} className="w-full" />
                </div>
              </div>
              <div>
                <label className="text-[11px] mb-1 block text-slate-300">Purchase Request No.</label>
                <div
                  className={`flex min-h-[38px] min-w-0 items-stretch overflow-hidden rounded-[10px] border ${
                    isDark ? 'border-white/15 bg-slate-900/35 backdrop-blur-md' : 'border-gray-600/20 bg-white/50 backdrop-blur-sm'
                  }`}
                >
                  <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1 px-2 py-1.5">
                    <input
                      value={prYearPart}
                      onChange={(e) => setPrYearPart(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      className={`min-w-0 w-full rounded-md border-0 bg-transparent py-1 text-center text-[12px] font-mono outline-none ring-0 focus:ring-0 ${
                        isDark ? 'text-slate-100 placeholder:text-slate-500' : 'text-gray-900 placeholder:text-gray-500'
                      }`}
                      placeholder={prPrPlaceholder.year}
                    />
                    <span className={`shrink-0 text-[11px] ${isDark ? 'text-slate-500' : 'text-gray-400'}`}>-</span>
                    <input
                      value={prMonthPart}
                      onChange={(e) => setPrMonthPart(e.target.value.replace(/\D/g, '').slice(0, 2))}
                      className={`min-w-0 w-full rounded-md border-0 bg-transparent py-1 text-center text-[12px] font-mono outline-none ring-0 focus:ring-0 ${
                        isDark ? 'text-slate-100 placeholder:text-slate-500' : 'text-gray-900 placeholder:text-gray-500'
                      }`}
                      placeholder={prPrPlaceholder.month}
                    />
                    <span className={`shrink-0 text-[11px] ${isDark ? 'text-slate-500' : 'text-gray-400'}`}>-</span>
                    <input
                      value={prSeqPart}
                      onChange={(e) => setPrSeqPart(e.target.value.replace(/\D/g, '').slice(0, 3))}
                      className={`min-w-0 w-full rounded-md border-0 bg-transparent py-1 text-center text-[12px] font-mono outline-none ring-0 focus:ring-0 ${
                        isDark ? 'text-slate-100 placeholder:text-slate-500' : 'text-gray-900 placeholder:text-gray-500'
                      }`}
                      placeholder={prPrPlaceholder.seq}
                    />
                  </div>
                  {!isEdit && (
                    <div
                      className={`flex max-w-[min(100%,9.5rem)] shrink-0 flex-col items-stretch justify-center gap-1 border-l px-2 py-1.5 sm:max-w-none sm:flex-row sm:items-center sm:gap-2 ${
                        isDark ? 'border-white/12 bg-slate-950/40 backdrop-blur-sm' : 'border-gray-400/25 bg-white/55 backdrop-blur-sm'
                      }`}
                    >
                      <span
                        className={`text-center text-[10px] leading-tight sm:text-left ${
                          isDark ? 'text-slate-400' : 'text-gray-500'
                        }`}
                      >
                        Next
                        <span
                          className={`mt-0.5 block font-mono text-[9px] tabular-nums tracking-tight sm:mt-0 sm:ml-1 sm:inline ${
                            isDark ? 'text-slate-200' : 'text-gray-800'
                          }`}
                        >
                          {suggestedPR.year}-{suggestedPR.month}-{suggestedPR.seq}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const next = nextPartsFromFields(prYearPart, prMonthPart, prSeqPart, defaults.year, defaults.month);
                          setPrYearPart(next.year);
                          setPrMonthPart(next.month);
                          setPrSeqPart(next.seq);
                        }}
                        className={`whitespace-nowrap rounded-lg px-2 py-1 text-[10px] font-semibold transition-colors ${
                          isDark
                            ? 'bg-violet-500/20 text-violet-300 hover:bg-violet-500/30'
                            : 'bg-violet-100 text-violet-700 hover:bg-violet-200'
                        }`}
                      >
                        Use next
                      </button>
                    </div>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] mb-1 block text-slate-300">End User</label>
                  <ThemedSelect
                    value={officeOptions.includes(endUser) ? endUser : (officeOptions[0] ?? '')}
                    onValueChange={setEndUser}
                    options={officeOptions}
                    isDark={isDark}
                    placeholder="Select office"
                    className="mx-auto max-w-[10.5rem]"
                  />
                </div>
                <div>
                  <label className="text-[11px] mb-1 block text-slate-300">Date Recorded</label>
                  <DatePicker value={dateRecorded} onChange={setDateRecorded} isDark={isDark} />
                </div>
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="text-[11px] mb-1 block text-slate-300">Description</label>
                <div className={textRowShell}>
                  <input
                    value={description}
                    onChange={(ev) => setDescription(ev.target.value)}
                    className={textRowInput}
                    placeholder="Enter description..."
                    required
                    aria-label="Description"
                  />
                  <div className={textRowSidebar}>
                    <button
                      type="button"
                      onClick={() => setDescription('')}
                      className={`whitespace-nowrap ${clearPillBtn}`}
                      aria-label="Clear description"
                    >
                      Clear
                    </button>
                  </div>
                </div>
              </div>
              <div>
                <label className="text-[11px] mb-1 block text-slate-300">Activity</label>
                <div className={textRowShell}>
                  <input
                    value={activity}
                    onChange={(ev) => setActivity(ev.target.value)}
                    className={textRowInput}
                    placeholder="Enter activity..."
                    required
                    aria-label="Activity"
                  />
                  <div className={textRowSidebar}>
                    <button
                      type="button"
                      onClick={() => setActivity('')}
                      className={`whitespace-nowrap ${clearPillBtn}`}
                      aria-label="Clear activity"
                    >
                      Clear
                    </button>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] mb-1 block text-slate-300">Amount</label>
                  <input
                    value={amount}
                    onChange={(ev) => setAmount(formatAmountTyping(ev.target.value))}
                    className={`w-full rounded-[10px] border px-3 py-1.5 text-[12px] ${inputClass}`}
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    required
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <label className="text-[11px] mb-1 block text-slate-300">Time Recorded</label>
                  <TimePicker value={timeRecorded} onChange={setTimeRecorded} isDark={isDark} className="w-full" />
                </div>
              </div>
              <div>
                <label className="text-[11px] mb-1 block text-slate-300">Purchase Request No.</label>
                <div
                  className={`flex min-h-[38px] items-stretch overflow-hidden rounded-[10px] border ${
                    isDark ? 'border-white/15 bg-slate-900/35 backdrop-blur-md' : 'border-gray-600/20 bg-white/50 backdrop-blur-sm'
                  }`}
                >
                  <input
                    value={poPurchaseRequestSeq}
                    onChange={(e) => setPoPurchaseRequestSeq(e.target.value.replace(/\D/g, '').slice(0, 3))}
                    className={`min-w-0 flex-1 border-0 bg-transparent px-3 py-2 text-[13px] font-mono tracking-[0.35em] outline-none ring-0 focus:ring-0 ${
                      isDark ? 'text-slate-100 placeholder:text-slate-500' : 'text-gray-900 placeholder:text-gray-500'
                    }`}
                    placeholder={poPrSeqPlaceholder}
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={3}
                    aria-label="Purchase request sequence number"
                  />
                  {!isEdit && (
                    <div
                      className={`flex shrink-0 items-center gap-2 border-l px-2.5 py-1 ${
                        isDark ? 'border-white/12 bg-slate-950/40 backdrop-blur-sm' : 'border-gray-400/25 bg-white/55 backdrop-blur-sm'
                      }`}
                    >
                      <span
                        className={`text-[10px] leading-tight ${
                          isDark ? 'text-slate-400' : 'text-gray-500'
                        }`}
                      >
                        Next
                        <span
                          className={`ml-1 inline-block font-mono text-[11px] tabular-nums ${
                            isDark ? 'text-slate-200' : 'text-gray-800'
                          }`}
                        >
                          {suggestedPoPrSeq}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setPoPurchaseRequestSeq(suggestedPoPrSeq)}
                        className={`whitespace-nowrap rounded-lg px-2 py-1 text-[10px] font-semibold transition-colors ${
                          isDark
                            ? 'bg-violet-500/20 text-violet-300 hover:bg-violet-500/30'
                            : 'bg-violet-100 text-violet-700 hover:bg-violet-200'
                        }`}
                      >
                        Use next
                      </button>
                    </div>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] mb-1 block text-slate-300">End User</label>
                  <ThemedSelect
                    value={officeOptions.includes(endUser) ? endUser : (officeOptions[0] ?? '')}
                    onValueChange={setEndUser}
                    options={officeOptions}
                    isDark={isDark}
                    placeholder="Select office"
                    className="mx-auto max-w-[10.5rem]"
                  />
                </div>
                <div>
                  <label className="text-[11px] mb-1 block text-slate-300">Date Recorded</label>
                  <DatePicker value={dateRecorded} onChange={setDateRecorded} isDark={isDark} />
                </div>
              </div>
            </>
          )}

          {error && <p className="text-[11px] text-red-400">{error}</p>}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className={`rounded-[10px] border px-4 py-1.5 text-[12px] ${inputClass}`}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className={
                type === 'PO'
                  ? 'rounded-[10px] min-w-[92px] px-4 py-1.5 text-[12px] text-white disabled:opacity-60 transition-all hover:brightness-110 active:brightness-95'
                  : 'rounded-[10px] min-w-[92px] px-4 py-1.5 text-[12px] text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60'
              }
              style={
                type === 'PO'
                  ? {
                      fontWeight: 600,
                      background: 'linear-gradient(135deg, #8b5cf6, #a855f7)',
                      boxShadow: '0 4px 12px rgba(139,92,246,0.35)',
                    }
                  : { fontWeight: 600 }
              }
            >
              {saving ? 'Saving...' : isEdit ? 'Save Changes' : type === 'PR' ? 'Add PR' : 'Add PO'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
