import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiBase } from '../utils/apiBase';
import { apiFetch, setApiBearerToken } from '../utils/apiFetch';

export function normalizeOfficeName(name: string): string {
  const trimmed = name.trim().replace(/\u2019/g, "'");
  if (!trimmed) return trimmed;
  const upper = trimmed.toUpperCase();
  if (upper === 'TOURIS' || upper === 'TOURIS OFFICE') return 'TOURISM OFFICE';
  if (upper.includes('OFFICE')) return trimmed;
  return `${trimmed} OFFICE`;
}

export const OFFICES = [
  'MENRO', 'TOURIS', "MAYOR'S OFFICE", 'MSWD', 'BUDGET', 'LCR', 'BAC',
  'MPDC', 'TREASURY', 'COA', 'ACCOUNTING', 'MDRRMO', 'ENGINEERING OFFICE',
  'RHU', "ASSESSOR'S OFFICE", 'DEPARTMENT OF AGRICULTURE',
].map(normalizeOfficeName);

export const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export interface User {
  id: string;
  username: string;
  email: string;
}

export interface PREntry {
  id: string;
  amount: number;
  endUser: string;
  purchaseOrderNo?: string | null;
  purchaseRequestNo?: string | null;
  remarks?: string | null;
  status: 'Pending' | 'Posted';
  month: number;
  year: number;
  createdAt?: string;
}

export interface POEntry {
  id: string;
  description: string;
  activity: string;
  amount: number;
  endUser: string;
  purchaseRequestNo?: string | null;
  month: number;
  year: number;
  createdAt?: string;
}

/** Per-month caps: PR total and PO total are enforced separately on the server. */
export type MonthlyLimitPair = { pr: number; po: number };

function parseMonthlyLimitsFromApi(limits: unknown): Record<string, MonthlyLimitPair> {
  if (!limits || typeof limits !== 'object') return {};
  const out: Record<string, MonthlyLimitPair> = {};
  for (const [key, val] of Object.entries(limits as Record<string, unknown>)) {
    if (val && typeof val === 'object' && 'pr' in val && 'po' in val) {
      const o = val as { pr: unknown; po: unknown };
      out[key] = {
        pr: Math.max(0, Number(o.pr) || 0),
        po: Math.max(0, Number(o.po) || 0),
      };
    } else if (typeof val === 'number') {
      const n = Math.max(0, val);
      out[key] = { pr: n, po: n };
    }
  }
  return out;
}

interface AppContextType {
  currentUser: User | null;
  prEntries: PREntry[];
  poEntries: POEntry[];
  offices: string[];
  officeBudgets: Record<string, number>;
  monthlyLimits: Record<string, MonthlyLimitPair>;
  isDarkMode: boolean;
  /**
   * PR/PO add/edit modal slider factor (0.5–1). Effective CSS scale = value × ENTRY_FORM_BASE_SCALE (+15% at 100%).
   */
  entryFormScale: number;
  setEntryFormScale: (scale: number) => void;
  login: (email: string, password: string) => { success: boolean; message: string };
  signup: (username: string, email: string, password: string) => { success: boolean; message: string };
  logout: () => void | Promise<void>;
  addPR: (entry: Omit<PREntry, 'id'>) => Promise<{ ok: true } | { ok: false; message: string }>;
  updatePR: (id: string, entry: Partial<PREntry>) => Promise<{ ok: true } | { ok: false; message: string }>;
  deletePR: (id: string) => Promise<{ ok: true } | { ok: false; message: string }>;
  togglePRStatus: (id: string) => Promise<{ ok: true } | { ok: false; message: string }>;
  addPO: (entry: Omit<POEntry, 'id'>) => Promise<{ ok: true } | { ok: false; message: string }>;
  updatePO: (id: string, entry: Partial<POEntry>) => Promise<{ ok: true } | { ok: false; message: string }>;
  deletePO: (id: string) => Promise<{ ok: true } | { ok: false; message: string }>;
  setOfficeBudget: (office: string, budget: number) => Promise<boolean>;
  addOffice: (officeName: string) => { ok: true } | { ok: false; message: string };
  deleteOffice: (officeName: string) => { ok: true } | { ok: false; message: string };
  setMonthlyLimit: (year: number, month: number, prLimit: number, poLimit: number) => Promise<boolean>;
  toggleDarkMode: () => void;
}

const AppContext = createContext<AppContextType | null>(null);

function loadFromStorage<T>(key: string, defaultValue: T): T {
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : defaultValue;
  } catch {
    return defaultValue;
  }
}

function saveToStorage<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value));
}

/** Fixed layout width (px) for PR/PO entry modal; scaling is transform-only around this base. */
export const ENTRY_FORM_MODAL_BASE_WIDTH_PX = 380;

/** Constant +15% vs the pre-boost single-scale look; multiplied by the settings slider (50–100%). */
export const ENTRY_FORM_BASE_SCALE = 1.15;

const ENTRY_FORM_SCALE_KEY = 'prs_entryFormScale';
const DEFAULT_ENTRY_FORM_SCALE = 1;

function clampEntryFormScale(n: number): number {
  const s = Number(n);
  if (!Number.isFinite(s)) return DEFAULT_ENTRY_FORM_SCALE;
  return Math.min(1, Math.max(0.5, Math.round(s * 100) / 100));
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(() =>
    loadFromStorage('prs_currentUser', null)
  );
  const [prEntries, setPrEntries] = useState<PREntry[]>([]);
  const [poEntries, setPoEntries] = useState<POEntry[]>([]);
  const [offices, setOffices] = useState<string[]>(() =>
    loadFromStorage('prs_offices', OFFICES)
  );
  const [officeBudgets, setOfficeBudgets] = useState<Record<string, number>>({});
  const [monthlyLimits, setMonthlyLimits] = useState<Record<string, MonthlyLimitPair>>({});
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() =>
    loadFromStorage('prs_darkMode', false)
  );
  const [entryFormScale, setEntryFormScaleState] = useState<number>(() =>
    clampEntryFormScale(loadFromStorage(ENTRY_FORM_SCALE_KEY, DEFAULT_ENTRY_FORM_SCALE))
  );

  useEffect(() => { saveToStorage('prs_currentUser', currentUser); }, [currentUser]);
  useEffect(() => { saveToStorage('prs_darkMode', isDarkMode); }, [isDarkMode]);
  useEffect(() => { saveToStorage(ENTRY_FORM_SCALE_KEY, entryFormScale); }, [entryFormScale]);
  useEffect(() => { saveToStorage('prs_offices', offices); }, [offices]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const meRes = await apiFetch('/api/auth/me');
        if (cancelled) return;
        if (meRes.status === 401) {
          setApiBearerToken(null);
          setCurrentUser(null);
          return;
        }
        if (meRes.ok) {
          const meJson = await meRes.json();
          if (cancelled) return;
          if (meJson.user) setCurrentUser(meJson.user);
        } else {
          return;
        }

        const [prRes, poRes, budgetRes, monthlyLimitRes] = await Promise.all([
          apiFetch('/api/pr'),
          apiFetch('/api/po'),
          apiFetch('/api/budgets'),
          apiFetch('/api/monthly-limits'),
        ]);
        if (cancelled) return;
        if (prRes.status === 401 || poRes.status === 401) {
          setApiBearerToken(null);
          setCurrentUser(null);
          return;
        }
        if (prRes.ok) {
          const prJson = await prRes.json();
          if (cancelled) return;
          const prItems = (prJson.items ?? []).map((e: PREntry) => ({
            ...e,
            endUser: normalizeOfficeName(e.endUser),
          }));
          setPrEntries(prItems);
        }
        if (poRes.ok) {
          const poJson = await poRes.json();
          if (cancelled) return;
          const poItems = (poJson.items ?? []).map((e: POEntry) => ({
            ...e,
            endUser: normalizeOfficeName(e.endUser),
          }));
          setPoEntries(poItems);
        }
        if (budgetRes.ok) {
          const budJson = await budgetRes.json();
          if (cancelled) return;
          const budgets = budJson.budgets ?? {};
          const normalizedBudgets = Object.fromEntries(
            Object.entries(budgets).map(([office, budget]) => [normalizeOfficeName(office), budget]),
          );
          setOfficeBudgets(normalizedBudgets);
        }
        if (monthlyLimitRes.ok) {
          const limitJson = await monthlyLimitRes.json();
          if (cancelled) return;
          setMonthlyLimits(parseMonthlyLimitsFromApi(limitJson.limits));
        }
      } catch {
        // ignore: backend not running
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    try {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        if (res.status === 502 || res.status === 504) {
          return { success: false, message: 'Server not available. Start the API server.' };
        }
        const msg = (await res.json().catch(() => null))?.message ?? 'Invalid email or password';
        return { success: false, message: msg };
      }
      const json = await res.json();
      if (typeof json.token === 'string') {
        setApiBearerToken(json.token);
      }
      setCurrentUser(json.user);
      return { success: true, message: 'Login successful' };
    } catch (err) {
      console.error('Login error:', err);
      return { success: false, message: 'Server not available. Start the API server.' };
    }
  }, []);

  const signup = useCallback(async (username: string, email: string, password: string) => {
    try {
      const res = await apiFetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email, password }),
      });
      if (!res.ok) {
        if (res.status === 502 || res.status === 504) {
          return { success: false, message: 'Server not available. Start the API server.' };
        }
        const msg = (await res.json().catch(() => null))?.message ?? 'Signup failed';
        return { success: false, message: msg };
      }
      const json = await res.json();
      if (typeof json.token === 'string') {
        setApiBearerToken(json.token);
      }
      setCurrentUser(json.user);
      return { success: true, message: 'Account created successfully' };
    } catch {
      return { success: false, message: 'Server not available. Start the API server.' };
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      /* ignore */
    }
    setApiBearerToken(null);
    setCurrentUser(null);
  }, []);

  const addOffice = useCallback((officeName: string) => {
    const normalized = normalizeOfficeName(officeName);
    if (!normalized.trim()) return { ok: false as const, message: 'Office name is required' };
    const exists = offices.some(o => normalizeOfficeName(o) === normalizeOfficeName(normalized));
    if (exists) return { ok: false as const, message: 'Office already exists' };

    setOffices(prev => [...prev, normalized]);
    setOfficeBudgets(prev => {
      if (Object.prototype.hasOwnProperty.call(prev, normalized)) return prev;
      return { ...prev, [normalized]: 0 };
    });
    return { ok: true as const };
  }, [offices]);

  const deleteOffice = useCallback((officeName: string) => {
    const normalized = normalizeOfficeName(officeName);
    const exists = offices.some(o => normalizeOfficeName(o) === normalizeOfficeName(normalized));
    if (!exists) return { ok: false as const, message: 'Office not found' };
    if (offices.length <= 1) return { ok: false as const, message: 'At least one office is required' };

    setOffices(prev => prev.filter(o => normalizeOfficeName(o) !== normalizeOfficeName(normalized)));
    setOfficeBudgets(prev => {
      const next = { ...prev };
      for (const k of Object.keys(next)) {
        if (normalizeOfficeName(k) === normalizeOfficeName(normalized)) delete next[k];
      }
      return next;
    });
    return { ok: true as const };
  }, [offices]);

  const addPR = useCallback(async (entry: Omit<PREntry, 'id'>) => {
    try {
      const res = await apiFetch('/api/pr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entry),
      });
      if (res.status === 401) {
        setApiBearerToken(null);
        setCurrentUser(null);
        return { ok: false as const, message: 'Session expired. Please sign in again.' };
      }
      if (!res.ok) {
        const msg = (await res.json().catch(() => null))?.message ?? 'Failed to add PR';
        return { ok: false as const, message: msg };
      }
      const json = await res.json();
      setPrEntries(prev => [...prev, { ...json.item, endUser: normalizeOfficeName(json.item.endUser) }]);
      return { ok: true as const };
    } catch {
      return { ok: false as const, message: 'Server not available. Start the API server.' };
    }
  }, []);

  const updatePR = useCallback(async (id: string, entry: Partial<PREntry>) => {
    try {
      const res = await apiFetch(`/api/pr/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entry),
      });
      if (res.status === 401) {
        setApiBearerToken(null);
        setCurrentUser(null);
        return { ok: false as const, message: 'Session expired. Please sign in again.' };
      }
      if (!res.ok) {
        const msg = (await res.json().catch(() => null))?.message ?? 'Failed to update PR';
        return { ok: false as const, message: msg };
      }
      const json = await res.json();
      setPrEntries(prev => prev.map(e => e.id === id ? { ...json.item, endUser: normalizeOfficeName(json.item.endUser) } : e));
      return { ok: true as const };
    } catch {
      return { ok: false as const, message: 'Server not available. Start the API server.' };
    }
  }, []);

  const deletePR = useCallback(async (id: string) => {
    try {
      const res = await apiFetch(`/api/pr/${id}`, { method: 'DELETE' });
      if (res.status === 401) {
        setApiBearerToken(null);
        setCurrentUser(null);
        return { ok: false as const, message: 'Session expired. Please sign in again.' };
      }
      if (!res.ok && res.status !== 204) {
        const msg = (await res.json().catch(() => null))?.message ?? 'Failed to delete PR';
        return { ok: false as const, message: msg };
      }
      setPrEntries(prev => prev.filter(e => e.id !== id));
      return { ok: true as const };
    } catch {
      return { ok: false as const, message: 'Server not available. Start the API server.' };
    }
  }, []);

  const togglePRStatus = useCallback(async (id: string) => {
    const entry = prEntries.find(e => e.id === id);
    if (!entry) return { ok: false as const, message: 'Not found' };
    const next = entry.status === 'Pending' ? 'Posted' : 'Pending';
    return await updatePR(id, { status: next });
  }, [prEntries, updatePR]);

  const addPO = useCallback(async (entry: Omit<POEntry, 'id'>) => {
    try {
      const res = await apiFetch('/api/po', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entry),
      });
      if (res.status === 401) {
        setApiBearerToken(null);
        setCurrentUser(null);
        return { ok: false as const, message: 'Session expired. Please sign in again.' };
      }
      if (!res.ok) {
        const msg = (await res.json().catch(() => null))?.message ?? 'Failed to add PO';
        return { ok: false as const, message: msg };
      }
      const json = await res.json();
      setPoEntries(prev => [...prev, { ...json.item, endUser: normalizeOfficeName(json.item.endUser) }]);
      return { ok: true as const };
    } catch {
      return { ok: false as const, message: 'Server not available. Start the API server.' };
    }
  }, []);

  const updatePO = useCallback(async (id: string, entry: Partial<POEntry>) => {
    try {
      const res = await apiFetch(`/api/po/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entry),
      });
      if (res.status === 401) {
        setApiBearerToken(null);
        setCurrentUser(null);
        return { ok: false as const, message: 'Session expired. Please sign in again.' };
      }
      if (!res.ok) {
        const msg = (await res.json().catch(() => null))?.message ?? 'Failed to update PO';
        return { ok: false as const, message: msg };
      }
      const json = await res.json();
      setPoEntries(prev => prev.map(e => e.id === id ? { ...json.item, endUser: normalizeOfficeName(json.item.endUser) } : e));
      return { ok: true as const };
    } catch {
      return { ok: false as const, message: 'Server not available. Start the API server.' };
    }
  }, []);

  const deletePO = useCallback(async (id: string) => {
    try {
      const res = await apiFetch(`/api/po/${id}`, { method: 'DELETE' });
      if (res.status === 401) {
        setApiBearerToken(null);
        setCurrentUser(null);
        return { ok: false as const, message: 'Session expired. Please sign in again.' };
      }
      if (!res.ok && res.status !== 204) {
        const msg = (await res.json().catch(() => null))?.message ?? 'Failed to delete PO';
        return { ok: false as const, message: msg };
      }
      setPoEntries(prev => prev.filter(e => e.id !== id));
      return { ok: true as const };
    } catch {
      return { ok: false as const, message: 'Server not available. Start the API server.' };
    }
  }, []);

  const setOfficeBudget = useCallback(async (office: string, budget: number): Promise<boolean> => {
    try {
      const normalizedOffice = normalizeOfficeName(office);
      const res = await apiFetch('/api/budgets', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ office: normalizedOffice, budget }),
      });
      if (res.status === 401) {
        setApiBearerToken(null);
        setCurrentUser(null);
        return false;
      }
      if (!res.ok && res.status !== 204) return false;
      setOfficeBudgets(prev => ({ ...prev, [normalizedOffice]: budget }));
      return true;
    } catch {
      return false;
    }
  }, []);

  const toggleDarkMode = useCallback(() => {
    setIsDarkMode(prev => !prev);
  }, []);

  const setEntryFormScale = useCallback((scale: number) => {
    setEntryFormScaleState(clampEntryFormScale(scale));
  }, []);

  const setMonthlyLimit = useCallback(async (year: number, month: number, prLimit: number, poLimit: number): Promise<boolean> => {
    try {
      const nPr = Number.isFinite(prLimit) ? Math.max(0, prLimit) : 0;
      const nPo = Number.isFinite(poLimit) ? Math.max(0, poLimit) : 0;
      const res = await apiFetch('/api/monthly-limits', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ year, month, prLimit: nPr, poLimit: nPo }),
      });
      if (res.status === 401) {
        setApiBearerToken(null);
        setCurrentUser(null);
        return false;
      }
      if (!res.ok && res.status !== 204) return false;

      const key = `${year}-${String(month).padStart(2, '0')}`;
      setMonthlyLimits(prev => ({ ...prev, [key]: { pr: nPr, po: nPo } }));
      return true;
    } catch {
      return false;
    }
  }, []);

  return (
    <AppContext.Provider value={{
      currentUser, prEntries, poEntries, offices, officeBudgets, monthlyLimits, isDarkMode,
      entryFormScale, setEntryFormScale,
      login, signup, logout,
      addPR, updatePR, deletePR, togglePRStatus,
      addPO, updatePO, deletePO,
      setOfficeBudget, addOffice, deleteOffice, setMonthlyLimit, toggleDarkMode
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
