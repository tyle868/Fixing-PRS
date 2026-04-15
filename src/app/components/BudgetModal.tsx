import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { normalizeOfficeName, useApp } from '../context/AppContext';
import { formatAmountFromNumber, formatAmountTyping, parseAmountString } from '../utils/amountInput';

interface Props {
  onClose: () => void;
  isDark: boolean;
  officeFilter?: string | null;
}

export function BudgetModal({ onClose, isDark, officeFilter = null }: Props) {
  const { offices, officeBudgets, setOfficeBudget } = useApp();
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      offices.map((office) => {
        const n = Number(officeBudgets[normalizeOfficeName(office)] ?? 0);
        return [office, Number.isFinite(n) ? formatAmountFromNumber(n) : ''];
      }),
    ),
  );
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');

  const visibleOffices = officeFilter
    ? offices.filter((o) => normalizeOfficeName(o) === normalizeOfficeName(officeFilter))
    : offices;

  async function handleSave() {
    setSaving(true);
    setFeedback('');
    let okCount = 0;
    for (const office of visibleOffices) {
      const raw = values[office] ?? '0';
      const parsed = parseAmountString(raw);
      const budget = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
      const ok = await setOfficeBudget(office, budget);
      if (ok) okCount += 1;
    }
    setSaving(false);
    if (okCount === visibleOffices.length) {
      setFeedback('Budgets saved');
      onClose();
    } else {
      setFeedback('Some budgets failed to save');
    }
  }

  const shell = isDark ? 'bg-gray-900 border-gray-700 text-gray-100' : 'bg-white border-gray-200 text-gray-900';
  const input = isDark ? 'bg-gray-800 border-gray-700 text-gray-100' : 'bg-white border-gray-300 text-gray-900';

  return createPortal(
    <div className="fixed inset-0 z-[1100] bg-black/50 flex items-center justify-center p-4">
      <div className={`w-full max-w-lg rounded-2xl border shadow-2xl ${shell}`}>
        <div className="px-5 py-4 border-b border-inherit">
          <h3 className="text-lg" style={{ fontWeight: 700 }}>Set Annual Budgets</h3>
        </div>
        <div className="p-5 space-y-3 max-h-[70vh] overflow-y-auto">
          {visibleOffices.map((office) => (
            <div key={office}>
              <label className="text-sm">{office}</label>
              <input
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={values[office] ?? ''}
                onChange={(e) =>
                  setValues((prev) => ({ ...prev, [office]: formatAmountTyping(e.target.value) }))
                }
                className={`w-full mt-1 rounded-lg border px-3 py-2 text-sm ${input}`}
                placeholder="0.00"
              />
            </div>
          ))}
          {feedback && <p className="text-sm text-red-500">{feedback}</p>}
        </div>
        <div className="px-5 py-4 border-t border-inherit flex justify-end gap-2">
          <button type="button" onClick={onClose} className={`rounded-lg border px-4 py-2 text-sm ${input}`}>Cancel</button>
          <button type="button" onClick={handleSave} disabled={saving} className="rounded-lg px-4 py-2 text-sm text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60">
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
