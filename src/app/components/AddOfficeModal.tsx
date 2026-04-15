import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../context/AppContext';

interface Props {
  onClose: () => void;
  isDark: boolean;
}

export function AddOfficeModal({ onClose, isDark }: Props) {
  const { addOffice } = useApp();
  const [officeName, setOfficeName] = useState('');
  const [error, setError] = useState('');

  const shell = isDark ? 'bg-gray-900 border-gray-700 text-gray-100' : 'bg-white border-gray-200 text-gray-900';
  const input = isDark ? 'bg-gray-800 border-gray-700 text-gray-100' : 'bg-white border-gray-300 text-gray-900';

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const result = addOffice(officeName);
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
          <h3 className="text-lg" style={{ fontWeight: 700 }}>Add Office</h3>
        </div>
        <form onSubmit={onSubmit} className="p-5 space-y-3">
          <input
            value={officeName}
            onChange={(e) => setOfficeName(e.target.value)}
            className={`w-full rounded-lg border px-3 py-2 text-sm ${input}`}
            placeholder="Office name"
            required
          />
          {error && <p className="text-sm text-red-500">{error}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={onClose} className={`rounded-lg border px-4 py-2 text-sm ${input}`}>Cancel</button>
            <button type="submit" className="rounded-lg px-4 py-2 text-sm text-white bg-blue-600 hover:bg-blue-700">Add</button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}

