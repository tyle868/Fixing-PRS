import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Plus, Download, Settings, Pencil, Trash2, ChevronUp, ChevronDown } from 'lucide-react';
import { useApp, PREntry, MONTHS } from '../context/AppContext';
import { AddEntryModal } from './AddEntryModal';
import { resolveTableBudgetPeriod, usageDisplay } from '../utils/monthlyBudgetUsage';
import { prRequestSequenceKey } from '../utils/prSequenceSort';

interface Props {
  isDark: boolean;
}

function formatCurrency(n: number) {
  return '\u20B1' + n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatTime(value?: string) {
  if (!value) return '';
  return new Date(value).toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' });
}

async function exportToExcel(entries: PREntry[], selectedMonth: number | 'All') {
  const ExcelJS = await import('exceljs');
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('PR');
  sheet.columns = [
    { header: 'Purchase Order No.', key: 'purchaseOrderNo', width: 22 },
    { header: 'Date Recorded', key: 'dateRecorded', width: 16 },
    { header: 'Time Recorded', key: 'timeRecorded', width: 16 },
    { header: 'Purchase Request No.', key: 'purchaseRequestNo', width: 22 },
    { header: 'Amount', key: 'amount', width: 16 },
    { header: 'End User', key: 'endUser', width: 18 },
    { header: 'Remarks', key: 'remarks', width: 28 },
    { header: 'Status', key: 'status', width: 12 },
  ];
  entries.forEach((e) => {
    sheet.addRow({
      purchaseOrderNo: e.purchaseOrderNo ?? '',
      dateRecorded: e.createdAt ? new Date(e.createdAt).toLocaleDateString('en-PH') : '',
      timeRecorded: formatTime(e.createdAt),
      purchaseRequestNo: e.purchaseRequestNo ?? '',
      amount: formatCurrency(e.amount),
      endUser: e.endUser,
      remarks: e.remarks ?? '',
      status: e.status,
    });
  });
  sheet.eachRow((row, rowNumber) => {
    row.eachCell((cell) => {
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
      if (rowNumber === 1) cell.font = { bold: true };
    });
  });
  const buf = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const monthLabel = selectedMonth === 'All' ? 'All' : MONTHS[selectedMonth - 1];
  const year = new Date().getFullYear();
  a.href = url;
  a.download = `PR_${monthLabel}_${year}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}

function GearMenu({ entry, isDark, onEdit, onDelete }: {
  entry: PREntry; isDark: boolean;
  onEdit: (e: PREntry) => void; onDelete: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number; placement: 'up' | 'down' } | null>(null);

  const menuClass = useMemo(() => (
    `rounded-xl shadow-xl border overflow-hidden min-w-[130px] ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`
  ), [isDark]);

  useLayoutEffect(() => {
    if (!open) return;
    const updatePos = () => {
      const btn = btnRef.current;
      if (!btn) return;
      const r = btn.getBoundingClientRect();
      const menuHeight = 92; // enough for 2 rows; avoids needing first render measurement
      const gap = 8;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const width = 170;

      const fitsDown = r.bottom + gap + menuHeight <= vh;
      const placement: 'up' | 'down' = fitsDown ? 'down' : 'up';
      const top = placement === 'down' ? r.bottom + gap : Math.max(8, r.top - gap - menuHeight);
      const left = Math.min(vw - width - 8, Math.max(8, r.right - width));
      setPos({ top, left, placement });
    };

    updatePos();

    const onDocMouseDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (btnRef.current?.contains(t)) return;
      if (menuRef.current?.contains(t)) return;
      setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };

    window.addEventListener('scroll', updatePos, true);
    window.addEventListener('resize', updatePos);
    document.addEventListener('mousedown', onDocMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('scroll', updatePos, true);
      window.removeEventListener('resize', updatePos);
      document.removeEventListener('mousedown', onDocMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={() => setOpen(s => !s)}
        className={`p-1.5 rounded-lg transition-colors ${isDark ? 'text-gray-400 hover:bg-gray-700 hover:text-gray-200' : 'text-gray-400 hover:bg-gray-100 hover:text-gray-700'}`}>
        <Settings className="w-4 h-4" />
      </button>
      {open && pos && createPortal(
        <div
          ref={menuRef}
          className={`fixed z-[1000] ${menuClass}`}
          style={{ top: pos.top, left: pos.left }}
          role="menu"
        >
          <button
            type="button"
            onClick={() => { onEdit(entry); setOpen(false); }}
            className={`flex items-center gap-2 w-full px-4 py-2.5 text-sm transition-colors ${isDark ? 'text-gray-300 hover:bg-gray-700' : 'text-gray-700 hover:bg-blue-50'}`}>
            <Pencil className="w-3.5 h-3.5" /> Edit
          </button>
          <button
            type="button"
            onClick={() => { onDelete(entry.id); setOpen(false); }}
            className={`flex items-center gap-2 w-full px-4 py-2.5 text-sm transition-colors ${isDark ? 'text-red-400 hover:bg-gray-700' : 'text-red-500 hover:bg-red-50'}`}>
            <Trash2 className="w-3.5 h-3.5" /> Delete
          </button>
        </div>,
        document.body,
      )}
    </>
  );
}

export function PRTable({ isDark }: Props) {
  const { prEntries, poEntries, monthlyLimits, deletePR, togglePRStatus } = useApp();
  const [selectedMonth, setSelectedMonth] = useState<number | 'All'>(() => new Date().getMonth() + 1);
  const [showModal, setShowModal] = useState(false);
  const [editEntry, setEditEntry] = useState<PREntry | null>(null);
  const [sortCol, setSortCol] = useState<string | null>('purchaseRequestNo');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const { year: budgetYear, month: budgetMonth } = resolveTableBudgetPeriod(
    selectedMonth,
    prEntries,
    poEntries,
  );

  const filtered = selectedMonth === 'All'
    ? prEntries
    : prEntries.filter((e) => e.month === budgetMonth && e.year === budgetYear);

  const sorted = [...filtered].sort((a, b) => {
    if (sortCol === 'purchaseRequestNo') {
      const cmp = prRequestSequenceKey(a.purchaseRequestNo) - prRequestSequenceKey(b.purchaseRequestNo);
      if (cmp !== 0) return sortDir === 'asc' ? cmp : -cmp;
      return sortDir === 'asc'
        ? String(a.id).localeCompare(String(b.id))
        : String(b.id).localeCompare(String(a.id));
    }
    if (!sortCol) {
      return prRequestSequenceKey(a.purchaseRequestNo) - prRequestSequenceKey(b.purchaseRequestNo);
    }
    let av: any = a[sortCol as keyof PREntry];
    let bv: any = b[sortCol as keyof PREntry];
    if (typeof av === 'string') av = av.toLowerCase();
    if (typeof bv === 'string') bv = bv.toLowerCase();
    return sortDir === 'asc' ? (av > bv ? 1 : -1) : (av < bv ? 1 : -1);
  });

  const totalAmount = filtered.reduce((s, e) => s + e.amount, 0);
  const targetKey = `${budgetYear}-${String(budgetMonth).padStart(2, '0')}`;
  const targetLimit = monthlyLimits[targetKey]?.pr ?? 0;
  const targetSpent = prEntries
    .filter((e) => e.year === budgetYear && e.month === budgetMonth)
    .reduce((sum, e) => sum + e.amount, 0);
  const isCapReached = targetLimit > 0 && targetSpent >= targetLimit;
  const usage = usageDisplay(targetSpent, targetLimit);

  const handleSort = (col: string) => {
    if (sortCol === col) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortCol(col); setSortDir('asc'); }
  };

  const SortIcon = ({ col }: { col: string }) => (
    <span className="ml-1 inline-flex flex-col">
      {sortCol === col && sortDir === 'asc' ? <ChevronUp className="w-3 h-3" /> : sortCol === col ? <ChevronDown className="w-3 h-3" /> : null}
    </span>
  );

  const tableWrap = isDark
    ? 'bg-gray-900/40 backdrop-blur-xl border-white/10'
    : 'bg-white/15 backdrop-blur-xl border-white/45';
  const theadBg = isDark ? 'bg-gray-800/45 backdrop-blur-md' : 'bg-white/25 backdrop-blur-md';
  const thText = isDark ? 'text-gray-300' : 'text-gray-600';
  const tdText = isDark ? 'text-gray-200' : 'text-gray-700';
  const rowHover = isDark ? 'hover:bg-gray-700/60' : 'hover:bg-white/50';
  const borderC = isDark ? 'border-gray-700' : 'border-white/40';
  const totalRow = isDark ? 'bg-gray-700/60 text-blue-300' : 'bg-blue-50/60 text-blue-700';

  return (
    <div className="flex flex-col h-full">
      {/* Top controls */}
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <div>
          <h2 className={`text-xl ${isDark ? 'text-white' : 'text-gray-800'}`} style={{ fontWeight: 700 }}>
            Purchase Request
          </h2>
          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{filtered.length} records</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => { void exportToExcel(sorted, selectedMonth); }}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-sm transition-colors ${isDark ? 'border-gray-600 text-gray-300 hover:bg-gray-700' : 'border-white/50 text-gray-600 hover:bg-white/50 backdrop-blur-sm bg-white/30'}`}
            style={{ fontWeight: 500 }}>
            <Download className="w-4 h-4" /> Export Excel
          </button>
          <button
            onClick={() => {
              if (isCapReached) {
                alert(`You reached the cap limit for ${targetKey}. New entries are disabled for this month.`);
                return;
              }
              setEditEntry(null);
              setShowModal(true);
            }}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-white text-sm transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            disabled={isCapReached}
            style={{ fontWeight: 600, background: 'linear-gradient(135deg, #3b82f6, #6366f1)', boxShadow: '0 4px 12px rgba(59,130,246,0.35)' }}>
            <Plus className="w-4 h-4" /> Add New
          </button>
        </div>
      </div>
      {isCapReached && (
        <p className={`text-xs mb-3 ${isDark ? 'text-red-300' : 'text-red-600'}`} style={{ fontWeight: 600 }}>
          Cap reached for {targetKey}. You cannot add new entries for this month.
        </p>
      )}

      {/* Month filter */}
      <div className="flex flex-wrap gap-2 mb-4">
        <button
          onClick={() => setSelectedMonth('All')}
          className={`px-3 py-1.5 rounded-lg text-xs transition-colors ${selectedMonth === 'All'
            ? 'bg-blue-500 text-white shadow-md'
            : isDark ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-white/40 text-gray-600 hover:bg-white/60 border border-white/50'}`}
          style={{ fontWeight: 500 }}>
          All
        </button>
        {MONTHS.map((m, i) => (
          <button key={m}
            onClick={() => setSelectedMonth(i + 1)}
            className={`px-3 py-1.5 rounded-lg text-xs transition-colors ${selectedMonth === i + 1
              ? 'bg-blue-500 text-white shadow-md'
              : isDark ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-white/40 text-gray-600 hover:bg-white/60 border border-white/50'}`}
            style={{ fontWeight: 500 }}>
            {m.slice(0, 3)}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className={`rounded-2xl border overflow-hidden shadow-lg flex-1 ${tableWrap}`}>
        <div className="overflow-x-auto overflow-y-auto max-h-[calc(100vh-360px)]">
          <table className="w-full min-w-[1060px]">
            <thead className={`sticky top-0 z-10 ${theadBg}`}>
              <tr>
                {[
                  { label: 'Purchase Order No.', col: 'purchaseOrderNo' },
                  { label: 'Date Recorded', col: 'createdAt' },
                  { label: 'Time Recorded', col: 'createdAt' },
                  { label: 'Purchase Request No.', col: 'purchaseRequestNo' },
                  { label: 'Amount', col: 'amount' },
                  { label: 'End User', col: 'endUser' },
                  { label: 'Remarks', col: 'remarks' },
                ].map(({ label, col }) => (
                  <th key={col}
                    onClick={() => handleSort(col)}
                    className={`px-4 py-3 text-center text-xs border-b ${borderC} ${thText} cursor-pointer hover:opacity-80 select-none`}
                    style={{ fontWeight: 600 }}>
                    {label}<SortIcon col={col} />
                  </th>
                ))}
                <th className={`px-4 py-3 text-center text-xs border-b ${borderC} ${thText}`} style={{ fontWeight: 600 }}>Status</th>
                <th className={`px-4 py-3 text-center text-xs border-b ${borderC} ${thText}`} style={{ fontWeight: 600 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {sorted.length === 0 && (
                <tr>
                  <td colSpan={9} className={`px-4 py-12 text-center text-sm ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                    No PR entries found. Click "Add New" to get started.
                  </td>
                </tr>
              )}
              {sorted.map((entry, idx) => (
                <tr key={entry.id} className={`border-b ${borderC} transition-colors ${rowHover}`}>
                  <td className={`px-4 py-3 text-sm text-center ${tdText}`} style={{ fontWeight: 500 }}>
                    {entry.purchaseOrderNo ?? ''}
                  </td>
                  <td className={`px-4 py-3 text-sm text-center ${tdText}`}>
                    {entry.createdAt ? new Date(entry.createdAt).toLocaleDateString('en-PH') : ''}
                  </td>
                  <td className={`px-4 py-3 text-sm text-center ${tdText}`}>
                    {formatTime(entry.createdAt)}
                  </td>
                  <td className={`px-4 py-3 text-sm text-center ${tdText}`} style={{ fontWeight: 500 }}>
                    {entry.purchaseRequestNo ?? ''}
                  </td>
                  <td className={`px-4 py-3 text-sm text-center ${tdText}`} style={{ fontWeight: 500 }}>
                    {formatCurrency(entry.amount)}
                  </td>
                  <td className={`px-4 py-3 text-sm text-center ${tdText}`}>
                    <span className={`inline-block px-2 py-0.5 rounded-md text-xs text-center ${isDark ? 'bg-gray-700 text-blue-300' : 'bg-blue-100 text-blue-700'}`} style={{ fontWeight: 500 }}>
                      {entry.endUser}
                    </span>
                  </td>
                  <td className={`px-4 py-3 text-sm text-center ${tdText} max-w-[240px]`}>
                    <div className="truncate" title={entry.remarks ?? ''}>{entry.remarks ?? ''}</div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button
                      onClick={() => togglePRStatus(entry.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs transition-all ${entry.status === 'Posted'
                        ? 'bg-green-500 text-white shadow-sm hover:bg-green-600'
                        : isDark ? 'bg-yellow-600/80 text-yellow-100 hover:bg-yellow-600' : 'bg-yellow-100 text-yellow-700 border border-yellow-300 hover:bg-yellow-200'}`}
                      style={{ fontWeight: 600 }}>
                      {entry.status}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-center">
                      <GearMenu
                        entry={entry}
                        isDark={isDark}
                        onEdit={(e) => { setEditEntry(e); setShowModal(true); }}
                        onDelete={deletePR}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {(sorted.length > 0 || targetLimit > 0) && (
          <div className={`flex items-center justify-between gap-4 px-4 py-3 border-t ${borderC}`}>
            <div className="w-1/4 min-w-[240px] max-w-[320px]">
              <p className={`text-sm mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`} style={{ fontWeight: 600 }}>
                PR monthly usage ({targetKey})
              </p>
              <div className={`h-4 rounded-full overflow-hidden ${isDark ? 'bg-gray-700' : 'bg-gray-200/80'}`}>
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${usage.barWidthPct}%`,
                    background: usage.labelUsedPct >= 100 ? '#ef4444' : usage.labelUsedPct >= 80 ? '#f59e0b' : '#3b82f6',
                  }}
                />
              </div>
              <p className={`text-xs mt-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                {targetLimit > 0
                  ? `${usage.labelUsedPct.toFixed(1)}% used • ${usage.remainingPct.toFixed(1)}% remaining (${formatCurrency(targetSpent)} / ${formatCurrency(targetLimit)})`
                  : 'No monthly limit set for this month.'}
              </p>
            </div>
            <div className={`rounded-xl border px-4 py-2 text-sm inline-flex items-center gap-6 ${totalRow} ${isDark ? 'border-gray-600' : 'border-blue-200'}`}>
              <span style={{ fontWeight: 700 }}>TOTAL: {formatCurrency(totalAmount)}</span>
              <span>{filtered.length} entries</span>
            </div>
          </div>
        )}
      </div>

      {showModal && (
        <AddEntryModal
          type="PR"
          editData={editEntry}
          onClose={() => { setShowModal(false); setEditEntry(null); }}
          isDark={isDark}
        />
      )}
    </div>
  );
}
