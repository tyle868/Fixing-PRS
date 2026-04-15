import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../context/AppContext';
import { ThemedSelect } from './ui/themed-select';

interface Props {
  onClose: () => void;
  isDark: boolean;
}

export function DeleteOfficeModal({ onClose, isDark }: Props) {
  const { offices, deleteOffice } = useApp();
  const [selected, setSelected] = useState<string>(offices[0] ?? '');
  const [error, setError] = useState('');

  const shell = isDark ? 'bg-gray-900 border-gray-700 text-gray-100' : 'bg-white border-gray-200 text-gray-900';
  const input = isDark ? 'bg-gray-800 border-gray-700 text-gray-100' : 'bg-white border-gray-300 text-gray-900';

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const result = deleteOffice(selected);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    onClose();
  }

  return createPortal(
    <div className="fixed inset-0 z-[1100] bg-black/50 flex items-center justify-center p-4">
      <div className={`w-full max-w-md rounded-2xl border shadow-2xl ${shell}`}>
        <div className="px-5 py-4 border-b border-inherit">
          <h3 className="text-lg" style={{ fontWeight: 700 }}>Delete Office</h3>
        </div>
        <form onSubmit={onSubmit} className="p-5 space-y-3">
          <ThemedSelect
            value={offices.includes(selected) ? selected : (offices[0] ?? '')}
            onValueChange={setSelected}
            options={offices}
            isDark={isDark}
            placeholder="Select office"
            className="rounded-lg py-2 text-sm"
          />
          {error && <p className="text-sm text-red-500">{error}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={onClose} className={`rounded-lg border px-4 py-2 text-sm ${input}`}>Cancel</button>
            <button type="submit" className="rounded-lg px-4 py-2 text-sm text-white bg-red-600 hover:bg-red-700">Delete</button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}

