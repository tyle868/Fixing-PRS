import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  Home, FileText, ShoppingCart, BarChart2, LogOut,
  Menu, Sun, Moon, ChevronRight, ChevronUp, ChevronDown,
  Settings, Check, X, FileCheck,
} from 'lucide-react';
import { ENTRY_FORM_BASE_SCALE, ENTRY_FORM_MODAL_BASE_WIDTH_PX, MONTHS, useApp } from '../context/AppContext';
import { formatWithCommas, parseCurrencyToNumber, sanitizeCurrencyInput } from '../utils/currencyInput';
import { PRTable } from '../components/PRTable';
import { POTable } from '../components/POTable';
import { Dashboard } from '../components/Dashboard';
import { CertificationOfPosting } from '../components/CertificationOfPosting';
import placerSeal from '../../assets/placer-seal.png';

type View = 'home' | 'pr' | 'po' | 'dashboard' | 'certification_of_posting';

function formatCurrency(n: number) {
  return '₱' + n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function clampEntrySliderPercent(p: number): number {
  return Math.min(100, Math.max(50, Math.round(p)));
}

/** Layout height of the mock card at base width (must match content to avoid clipping or empty bands). */
const ENTRY_PREVIEW_BASE_H = 322;

/** Preview: fixed viewport (max scale); only the inner sample scales so the settings dialog does not resize. */
function EntryFormScalePreview({ isDark, scale }: { isDark: boolean; scale: number }) {
  const baseW = ENTRY_FORM_MODAL_BASE_WIDTH_PX;
  const baseH = ENTRY_PREVIEW_BASE_H;
  const maxEff = ENTRY_FORM_BASE_SCALE;
  const viewportW = Math.ceil(baseW * maxEff);
  const viewportH = Math.ceil(baseH * maxEff);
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
  const headerBorder = isDark ? 'border-white/10' : 'border-gray-900/10';
  const fieldBorder = isDark ? 'border-white/15 bg-slate-900/35' : 'border-gray-600/20 bg-white/50';
  const labelClass = isDark ? 'text-slate-300' : 'text-slate-600';
  const inputClass = isDark
    ? 'rounded-[10px] border border-slate-500/50 bg-slate-800/55 px-3 py-1.5 text-[12px] text-slate-100'
    : 'rounded-[10px] border border-gray-300/80 bg-white/70 px-3 py-1.5 text-[12px] text-gray-900';
  return (
    <div
      className="flex w-full flex-col"
      style={{ width: viewportW, maxWidth: '100%' }}
    >
      <p
        className={`mb-2 text-center text-[10px] uppercase tracking-wide ${isDark ? 'text-gray-500' : 'text-gray-400'}`}
        style={{ fontWeight: 600 }}
      >
        Add-entry preview (slider changes only the sample inside this box)
      </p>
      <div
        className={`flex w-full items-center justify-center overflow-hidden rounded-xl border ${isDark ? 'border-white/10 bg-black/25' : 'border-gray-200 bg-gray-100/90'
          }`}
        style={{
          width: viewportW,
          maxWidth: '100%',
          height: viewportH,
          flexShrink: 0,
        }}
      >
        <div
          className="pointer-events-none select-none"
          style={{
            width: baseW,
            height: baseH,
            transform: `scale(${scale})`,
            transformOrigin: 'center center',
          }}
        >
          <div
            className={`h-full w-full overflow-hidden rounded-[20px] ${modalShell}`}
            style={{ maxWidth: baseW }}
          >
            <div className={`flex items-center justify-between border-b px-4 py-3 ${headerBorder}`}>
              <span className="text-[22px] leading-none tracking-tight" style={{ fontWeight: 700 }}>
                New PR
              </span>
              <span className="rounded-md p-1 opacity-50">
                <X className="h-4 w-4" />
              </span>
            </div>
            <div className={`space-y-3 px-4 py-3 ${isDark ? 'scrollbar-theme-dark' : 'scrollbar-theme-light'}`}>
              <div>
                <div className={`mb-1 text-[11px] ${labelClass}`}>Purchase Order No.</div>
                <div className={`flex min-h-[38px] items-center rounded-[10px] border px-3 py-1.5 ${fieldBorder}`}>
                  <span className="w-full text-center font-mono text-[12px] tabular-nums opacity-80">2026 — 04 — 001</span>
                </div>
              </div>
              <div>
                <div className={`mb-1 text-[11px] ${labelClass}`}>Amount</div>
                <input readOnly className={`w-full ${inputClass}`} value="12,500.00" aria-hidden />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className={`mb-1 text-[11px] ${labelClass}`}>End User</div>
                  <div className={`rounded-[10px] border px-2 py-1.5 text-[11px] ${fieldBorder}`}>MSWD</div>
                </div>
                <div>
                  <div className={`mb-1 text-[11px] ${labelClass}`}>Date</div>
                  <div className={`rounded-[10px] border px-2 py-1.5 text-[11px] ${fieldBorder}`}>2026-04-11</div>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <span className={`rounded-[10px] border px-3 py-1.5 text-[12px] opacity-70 ${inputClass}`}>Cancel</span>
                <span
                  className="rounded-[10px] px-3 py-1.5 text-[12px] text-white"
                  style={{ fontWeight: 600, background: 'linear-gradient(135deg, #2563eb, #1d4ed8)' }}
                >
                  Add PR
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function HomePage({ isDark }: { isDark: boolean }) {
  const { prEntries, poEntries, officeBudgets } = useApp();
  const totalPR = prEntries.reduce((s, e) => s + e.amount, 0);
  const totalPO = poEntries.reduce((s, e) => s + e.amount, 0);
  const totalBudget = Object.values(officeBudgets).reduce((s, v) => s + v, 0);

  const cardClass = isDark
    ? 'bg-gray-900/50 backdrop-blur-2xl border-white/10 ring-1 ring-white/5'
    : 'bg-white/60 backdrop-blur-2xl border-gray-200/50 ring-1 ring-black/5';
  const text = isDark ? 'text-gray-100' : 'text-gray-800';
  const subtext = isDark ? 'text-gray-400' : 'text-gray-500';

  return (
    <div className="w-full max-w-[1400px] mx-auto">
      <div className="mb-8">
        <h2 className={`text-3xl mb-1.5 ${text} tracking-tight`} style={{ fontFamily: 'var(--font-heading-moonet)', fontWeight: 800 }}>
          Overview
        </h2>
        <p className={`text-sm ${subtext} font-medium`}>Purchase Request & Order Management System</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total PR Entries', value: prEntries.length, sub: formatCurrency(totalPR), gradient: 'from-blue-600 to-blue-500', shadow: 'shadow-blue-500/20', icon: <FileText className="w-5 h-5" /> },
          { label: 'Total PO Entries', value: poEntries.length, sub: formatCurrency(totalPO), gradient: 'from-purple-600 to-indigo-500', shadow: 'shadow-purple-500/20', icon: <ShoppingCart className="w-5 h-5" /> },
          { label: 'PR Pending', value: prEntries.filter(e => e.status === 'Pending').length, sub: `${prEntries.filter(e => e.status === 'Posted').length} Posted`, gradient: 'from-orange-500 to-amber-500', shadow: 'shadow-orange-500/20', icon: <FileText className="w-5 h-5" /> },
          { label: 'Total Budget', value: formatCurrency(totalBudget), sub: `${Object.keys(officeBudgets).length} offices`, gradient: 'from-emerald-600 to-teal-500', shadow: 'shadow-emerald-500/20', icon: <BarChart2 className="w-5 h-5" /> },
        ].map(s => (
          <div key={s.label} className={`group relative flex flex-col overflow-hidden rounded-[24px] shadow-lg transition-all duration-300 hover:scale-[1.03] hover:shadow-xl ${s.shadow} ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'} border`}>
            {/* Top Half Gradient */}
            <div className={`px-5 py-5 bg-gradient-to-br ${s.gradient} text-white flex items-center justify-between relative`}>
              {/* Optional background element for texture */}
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none transition-transform group-hover:scale-125" />

              <div className="relative z-10 w-full flex justify-between items-start">
                <div className="flex flex-col">
                  <span className="flex items-center gap-2 mb-2 text-white shadow-sm opacity-90 backdrop-blur-md rounded-lg py-1 px-2.5 bg-black/10 w-fit">
                    {React.cloneElement(s.icon as React.ReactElement, { className: 'w-3.5 h-3.5' })}
                    <span className="text-[12px] font-bold tracking-wide uppercase">{s.label}</span>
                  </span>
                  <span className="text-4xl tracking-tight leading-none text-white drop-shadow-md" style={{ fontWeight: 800 }}>
                    {s.value}
                  </span>
                </div>
              </div>
            </div>

            {/* Bottom Half Info */}
            <div className={`px-5 py-4 flex items-center justify-between ${isDark ? 'bg-[#181924]/80' : 'bg-gray-50'}`}>
              <div className={`text-[13px] font-semibold ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                {s.sub}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className={`rounded-[24px] border border-transparent p-6 shadow-xl ${cardClass}`}>
        <h3 className={`text-base mb-4 ${text}`} style={{ fontWeight: 600 }}>Quick Stats</h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className={`text-xs mb-2 ${subtext}`} style={{ fontWeight: 500 }}>PR by Month (Recent)</p>
            {Array.from({ length: 3 }).map((_, i) => {
              const month = new Date().getMonth() - i;
              const m = month < 0 ? month + 12 : month;
              const count = prEntries.filter(e => e.month === m + 1).length;
              const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
              return (
                <div key={i} className="flex items-center gap-3 mb-2">
                  <span className={`text-xs w-8 ${subtext}`}>{monthNames[m]}</span>
                  <div className={`flex-1 h-2 rounded-full ${isDark ? 'bg-gray-700' : 'bg-gray-200/60'}`}>
                    <div className="h-full rounded-full bg-blue-500" style={{ width: count > 0 ? `${Math.min(100, count * 10)}%` : '0%' }} />
                  </div>
                  <span className={`text-xs w-4 ${subtext}`}>{count}</span>
                </div>
              );
            })}
          </div>
          <div>
            <p className={`text-xs mb-2 ${subtext}`} style={{ fontWeight: 500 }}>Top Spending Offices</p>
            {Object.entries(
              prEntries.reduce((acc, e) => ({ ...acc, [e.endUser]: (acc[e.endUser] || 0) + e.amount }), {} as Record<string, number>)
            ).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([office, amount]) => (
              <div key={office} className={`flex items-center justify-between mb-2 text-xs ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                <span className="truncate max-w-[100px]">{office}</span>
                <span style={{ fontWeight: 600 }}>{formatCurrency(amount)}</span>
              </div>
            ))}
            {prEntries.length === 0 && <p className={`text-xs ${subtext}`}>No data yet</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

export function MainPage() {
  const {
    currentUser, isDarkMode, toggleDarkMode, logout, monthlyLimits, setMonthlyLimit, prEntries, poEntries,
    entryFormScale, setEntryFormScale,
  } = useApp();
  const navigate = useNavigate();
  const [activeView, setActiveView] = useState<View>('home');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [accountActionsOpen, setAccountActionsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [scaleDraftPercent, setScaleDraftPercent] = useState(() =>
    clampEntrySliderPercent(Math.round(entryFormScale * 100)),
  );
  const now = new Date();
  const [limitMonth, setLimitMonth] = useState(now.getMonth() + 1);
  const [limitYear, setLimitYear] = useState(now.getFullYear());
  const [limitPrInput, setLimitPrInput] = useState('');
  const [limitPoInput, setLimitPoInput] = useState('');
  const [limitSaving, setLimitSaving] = useState(false);
  const [limitFeedback, setLimitFeedback] = useState('');

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const bg = isDarkMode
    ? 'bg-gray-950'
    : 'bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50';

  const sidebar = isDarkMode
    ? 'bg-gray-900/45 backdrop-blur-xl border-white/15'
    : 'bg-white/45 backdrop-blur-xl border-white/60';

  const sidebarText = isDarkMode ? 'text-gray-100' : 'text-gray-800';
  const sidebarSub = isDarkMode ? 'text-gray-400' : 'text-gray-500';

  const navItem = (view: View, Icon: React.ComponentType<{ className?: string }>, label: string) => {
    const isActive = activeView === view;
    const activeClass = isActive
      ? view === 'po'
        ? (isDarkMode ? 'bg-purple-600 text-white shadow-lg' : 'bg-purple-100 text-purple-900 shadow-md')
        : (isDarkMode ? 'bg-blue-600 text-white shadow-lg' : 'bg-white/60 text-blue-700 shadow-md')
      : (isDarkMode ? 'text-gray-300 hover:bg-gray-800 hover:text-white' : 'text-gray-600 hover:bg-white/40 hover:text-gray-900');
    return (
      <button
        key={view}
        onClick={() => {
          setActiveView(view);
        }}
        className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm transition-all ${activeClass}`}
        style={{ fontWeight: isActive ? 600 : 400 }}>
        <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? '' : isDarkMode ? 'text-gray-500' : 'text-gray-400'}`} />
        {sidebarOpen && <span className="truncate">{label}</span>}
        {sidebarOpen && isActive && <ChevronRight className="w-3.5 h-3.5 ml-auto" />}
      </button>
    );
  };

  const mainContent = isDarkMode
    ? 'bg-gray-950'
    : '';

  const activeLimitKey = `${limitYear}-${String(limitMonth).padStart(2, '0')}`;
  const activePair = monthlyLimits[activeLimitKey] ?? { pr: 0, po: 0 };

  React.useEffect(() => {
    setLimitPrInput(activePair.pr > 0 ? String(activePair.pr) : '');
    setLimitPoInput(activePair.po > 0 ? String(activePair.po) : '');
  }, [activeLimitKey, activePair.pr, activePair.po]);

  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();
  const currentMonthLimitKey = `${currentYear}-${String(currentMonth).padStart(2, '0')}`;
  const currentPair = monthlyLimits[currentMonthLimitKey] ?? { pr: 0, po: 0 };
  const currentPrSpent = prEntries
    .filter((e) => e.month === currentMonth && e.year === currentYear)
    .reduce((sum, e) => sum + e.amount, 0);
  const currentPoSpent = poEntries
    .filter((e) => e.month === currentMonth && e.year === currentYear)
    .reduce((sum, e) => sum + e.amount, 0);
  const prPct = currentPair.pr > 0 ? (currentPrSpent / currentPair.pr) * 100 : 0;
  const poPct = currentPair.po > 0 ? (currentPoSpent / currentPair.po) * 100 : 0;
  const currentMonthPct = Math.max(prPct, poPct);
  const hasAnyMonthlyCap = currentPair.pr > 0 || currentPair.po > 0;
  const isNearLimit = hasAnyMonthlyCap && currentMonthPct >= 80 && currentMonthPct < 100;
  const isOverLimit = hasAnyMonthlyCap && currentMonthPct >= 100;

  const sidebarInput = isDarkMode
    ? 'bg-gray-800 border-gray-700 text-gray-100 placeholder-gray-500'
    : 'bg-white/50 border-white/60 text-gray-800 placeholder-gray-400';
  const stepperBtn = isDarkMode
    ? 'bg-gray-700 border border-gray-600 text-gray-100 hover:bg-gray-600 active:bg-gray-500 shadow-sm'
    : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-100 active:bg-gray-200 shadow-sm';

  return (
    <div className={`flex h-screen overflow-hidden ${bg} ${isDarkMode ? 'scrollbar-theme-dark' : 'scrollbar-theme-light'}`}>
      {/* Sidebar */}
      <aside
        onMouseEnter={() => setSidebarOpen(true)}
        onMouseLeave={() => setSidebarOpen(false)}
        className={`flex-shrink-0 flex flex-col border-r transition-all duration-300 shadow-xl ${sidebar} ${sidebarOpen ? 'w-56' : 'w-16'}`}>
        {/* Logo */}
        <div className={`flex items-center gap-3 px-3 py-4 border-b ${isDarkMode ? 'border-gray-800' : 'border-white/40'}`}>
          <button
            onMouseEnter={() => setSidebarOpen(true)}
            className={`p-2 rounded-xl transition-colors flex-shrink-0 ${isDarkMode ? 'hover:bg-gray-800 text-gray-300' : 'hover:bg-white/50 text-gray-600'}`}>
            <Menu className="w-4 h-4" />
          </button>
          {sidebarOpen && (
            <div>
              <p className={`text-sm ${sidebarText}`} style={{ fontWeight: 700 }}>PRS System</p>
              <p className={`text-xs ${sidebarSub}`}>Management</p>
            </div>
          )}
        </div>

        {/* User — click to show settings gear */}
        {sidebarOpen && currentUser && (
          <div className={`px-4 py-3 border-b ${isDarkMode ? 'border-gray-800' : 'border-white/40'}`}>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setAccountActionsOpen((o) => !o)}
                className={`flex min-w-0 flex-1 items-center gap-2 rounded-xl px-1 py-0.5 text-left transition-colors ${isDarkMode ? 'hover:bg-gray-800/80' : 'hover:bg-white/40'
                  }`}
                aria-expanded={accountActionsOpen}
                aria-label="Account"
              >
                <div className="w-7 h-7 flex-shrink-0 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white text-xs" style={{ fontWeight: 700 }}>
                  {currentUser.username.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className={`text-xs truncate ${sidebarText}`} style={{ fontWeight: 600 }}>{currentUser.username}</p>
                  <p className={`text-xs truncate ${sidebarSub}`}>{currentUser.email}</p>
                </div>
              </button>
              {accountActionsOpen && (
                <button
                  type="button"
                  onClick={() => {
                    setScaleDraftPercent(clampEntrySliderPercent(Math.round(entryFormScale * 100)));
                    setSettingsOpen(true);
                  }}
                  className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl transition-colors ${isDarkMode
                      ? 'text-gray-300 hover:bg-gray-800 hover:text-white'
                      : 'text-gray-500 hover:bg-white/60 hover:text-gray-800'
                    }`}
                  title="System settings"
                  aria-label="Open system settings"
                >
                  <Settings className="h-4 w-4" strokeWidth={2} />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Nav */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItem('home', Home, 'Home')}
          {navItem('pr', FileText, 'Purchase Request')}
          {navItem('po', ShoppingCart, 'Purchase Order')}
          {navItem('certification_of_posting', FileCheck, 'Certification of Posting')}
        </nav>

        {/* Bottom nav */}
        <div className={`p-3 border-t space-y-1 ${isDarkMode ? 'border-gray-800' : 'border-white/40'}`}>
          {sidebarOpen && (
            <div className={`mb-1.5 rounded-[10px] border p-1.5 ${isDarkMode ? 'border-white/15 bg-gray-900/45 backdrop-blur-xl' : 'border-white/60 bg-white/45 backdrop-blur-xl'}`}>
              <p className={`text-[11px] mb-1.5 px-0.5 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`} style={{ fontWeight: 600 }}>
                Monthly limits (PR / PO)
              </p>
              <div className="grid grid-cols-2 gap-1 mb-1.5 px-0.5">
                <div className={`w-full rounded-[6px] border px-1 py-1 text-[11px] ${sidebarInput}`}>
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setLimitMonth((m) => (m <= 1 ? 12 : m - 1))}
                      className={`h-3.5 w-3.5 inline-flex items-center justify-center rounded transition-colors ${stepperBtn}`}
                      aria-label="Previous month"
                    >
                      <ChevronUp className="w-3 h-3" />
                    </button>
                    <span className="flex-1 text-center leading-none" style={{ fontWeight: 600 }}>
                      {MONTHS[limitMonth - 1]?.slice(0, 3)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setLimitMonth((m) => (m >= 12 ? 1 : m + 1))}
                      className={`h-3.5 w-3.5 inline-flex items-center justify-center rounded transition-colors ${stepperBtn}`}
                      aria-label="Next month"
                    >
                      <ChevronDown className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                <div className={`w-full rounded-[6px] border px-1 py-1 text-[11px] ${sidebarInput}`}>
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setLimitYear((y) => y - 1)}
                      className={`h-3.5 w-3.5 inline-flex items-center justify-center rounded transition-colors ${stepperBtn}`}
                      aria-label="Previous year"
                    >
                      <ChevronUp className="w-3 h-3" />
                    </button>
                    <span className="flex-1 text-center leading-none" style={{ fontWeight: 600 }}>
                      {limitYear}
                    </span>
                    <button
                      type="button"
                      onClick={() => setLimitYear((y) => y + 1)}
                      className={`h-3.5 w-3.5 inline-flex items-center justify-center rounded transition-colors ${stepperBtn}`}
                      aria-label="Next year"
                    >
                      <ChevronDown className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
              <div className="px-0.5">
                <label className={`block text-[9px] mb-0.5 leading-none ${isDarkMode ? 'text-gray-500' : 'text-gray-500'}`}>PR cap</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={formatWithCommas(limitPrInput)}
                  onChange={(e) => {
                    const raw = sanitizeCurrencyInput(e.target.value);
                    setLimitPrInput(raw);
                  }}
                  placeholder="0 = no limit"
                  className={`w-full rounded-[6px] border px-2 py-1 text-[11px] outline-none transition-colors mb-1 ${sidebarInput}`}
                />
                <label className={`block text-[9px] mb-0.5 leading-none ${isDarkMode ? 'text-gray-500' : 'text-gray-500'}`}>PO cap</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={formatWithCommas(limitPoInput)}
                  onChange={(e) => {
                    const raw = sanitizeCurrencyInput(e.target.value);
                    setLimitPoInput(raw);
                  }}
                  placeholder="0 = no limit"
                  className={`w-full rounded-[6px] border px-2 py-1 text-[11px] outline-none transition-colors ${sidebarInput}`}
                />
                <button
                  type="button"
                  disabled={limitSaving}
                  onClick={async () => {
                    setLimitFeedback('');
                    setLimitSaving(true);
                    const parsedPr = parseCurrencyToNumber(limitPrInput);
                    const parsedPo = parseCurrencyToNumber(limitPoInput);
                    const ok = await setMonthlyLimit(
                      limitYear,
                      limitMonth,
                      Number.isFinite(parsedPr) ? parsedPr : 0,
                      Number.isFinite(parsedPo) ? parsedPo : 0,
                    );
                    setLimitFeedback(ok ? 'Saved' : 'Save failed');
                    setLimitSaving(false);
                  }}
                  className={`mt-1 h-[24px] w-full rounded-[6px] px-2 flex justify-center items-center text-[11px] text-white disabled:opacity-60 leading-none ${activeView === 'po'
                      ? 'transition-all hover:brightness-110 active:brightness-95'
                      : isDarkMode
                        ? 'bg-blue-600 hover:bg-blue-500 transition-colors'
                        : 'bg-blue-500 hover:bg-blue-600 transition-colors'
                    }`}
                  style={
                    activeView === 'po'
                      ? {
                        fontWeight: 600,
                        background: 'linear-gradient(135deg, #8b5cf6, #a855f7)',
                        boxShadow: '0 2px 10px rgba(139,92,246,0.35)',
                      }
                      : { fontWeight: 600 }
                  }
                >
                  {limitSaving ? 'Saving...' : `Save limit`}
                </button>
                {limitFeedback && (
                  <p className={`text-[9px] mt-0.5 leading-tight ${limitFeedback === 'Saved' ? (isDarkMode ? 'text-green-400' : 'text-green-600') : 'text-red-500'}`}>
                    {limitFeedback}
                  </p>
                )}
                <p className={`text-[9px] mt-1 leading-[1.1] ${isDarkMode ? 'text-gray-500/80' : 'text-gray-500/80'}`}>
                  Caps per side; 0 is uncapped.
                </p>
              </div>
            </div>
          )}
          {navItem('dashboard', BarChart2, 'Dashboard')}
          <button
            onClick={handleLogout}
            className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm transition-colors ${isDarkMode ? 'text-red-400 hover:bg-red-900/30' : 'text-red-500 hover:bg-red-50/60'}`}>
            <LogOut className="w-4 h-4 flex-shrink-0" />
            {sidebarOpen && <span>Log Out</span>}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <div className={`flex items-center justify-between px-6 py-3 border-b flex-shrink-0 ${isDarkMode ? 'bg-gray-900/45 backdrop-blur-xl border-white/15' : 'bg-white/45 backdrop-blur-xl border-white/60'}`}>
          <div className={`flex items-center gap-3 min-h-10 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
            {activeView === 'home' ? (
              <>
                <img
                  src={placerSeal}
                  alt="Municipality of Placer, Surigao del Norte — official seal"
                  className="h-10 w-10 object-contain shrink-0 rounded-full ring-1 ring-white/10"
                />
                <span
                  className={`shrink-0 text-2xl leading-none tracking-tight ${isDarkMode ? 'text-gray-100' : 'text-gray-800'}`}
                  style={{ fontFamily: 'var(--font-heading-moonet)', fontWeight: 800 }}
                  aria-label="BAC"
                >
                  BAC
                </span>
              </>
            ) : (
              <span className="text-sm">
                {activeView === 'pr' && 'Purchase Request'}
                {activeView === 'po' && 'Purchase Order'}
                {activeView === 'certification_of_posting' && 'Certification of Posting'}
                {activeView === 'dashboard' && 'Budget Dashboard'}
              </span>
            )}
            {(isNearLimit || isOverLimit) && (
              <span
                className={`ml-2 inline-flex items-center rounded-full px-2.5 py-1 text-xs ${isOverLimit
                    ? (isDarkMode ? 'bg-red-900/40 text-red-300 border border-red-800' : 'bg-red-100 text-red-700 border border-red-300')
                    : (isDarkMode ? 'bg-amber-900/40 text-amber-300 border border-amber-700' : 'bg-amber-100 text-amber-700 border border-amber-300')
                  }`}
                style={{ fontWeight: 600 }}
              >
                {isOverLimit
                  ? `Monthly limit exceeded (${currentMonthPct.toFixed(1)}%)`
                  : `Monthly limit near (${currentMonthPct.toFixed(1)}%)`}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            {/* Theme switch */}
            <div className="flex items-center gap-2">
              <Sun className={`w-4 h-4 ${isDarkMode ? 'text-gray-500' : 'text-amber-500'}`} />
              <button
                onClick={toggleDarkMode}
                className={`relative w-11 h-6 rounded-full transition-colors flex-shrink-0 ${isDarkMode ? 'bg-blue-600' : 'bg-gray-300'}`}>
                <span
                  className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${isDarkMode ? 'translate-x-5' : 'translate-x-0'}`} />
              </button>
              <Moon className={`w-4 h-4 ${isDarkMode ? 'text-blue-400' : 'text-gray-400'}`} />
            </div>
          </div>
        </div>

        {/* Content area */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeView === 'home' && <HomePage isDark={isDarkMode} />}
          {activeView === 'pr' && <PRTable isDark={isDarkMode} />}
          {activeView === 'po' && <POTable isDark={isDarkMode} />}
          {activeView === 'certification_of_posting' && <CertificationOfPosting isDark={isDarkMode} />}
          {activeView === 'dashboard' && <Dashboard isDark={isDarkMode} />}
        </div>
      </main>

      {settingsOpen && (
        <div
          className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="system-settings-title"
          onClick={() => setSettingsOpen(false)}
        >
          <div
            className={`w-full max-w-4xl min-w-0 rounded-2xl border p-4 shadow-xl sm:p-5 ${isDarkMode
                ? 'border-white/15 bg-gray-900/95 text-gray-100'
                : 'border-white/60 bg-white/95 text-gray-800'
              }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 id="system-settings-title" className="text-sm" style={{ fontWeight: 700 }}>
                System settings
              </h2>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className={`rounded-lg p-1.5 transition-colors ${isDarkMode ? 'hover:bg-gray-800 text-gray-400' : 'hover:bg-gray-100 text-gray-500'
                  }`}
                aria-label="Close settings"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-[minmax(0,280px)_440px] lg:items-start">
              <div className="min-w-0">
                <p className={`mb-3 text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                  Slider 50–100% scales the add/edit PR and PO windows around a fixed layout base, with a constant +15% boost at 100%. Preview matches the real modal. Confirm with the check.
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="range"
                    min={50}
                    max={100}
                    step={1}
                    value={scaleDraftPercent}
                    onChange={(e) => setScaleDraftPercent(Number(e.target.value))}
                    className={`h-1.5 min-w-[140px] flex-1 cursor-pointer accent-blue-600 ${isDarkMode ? 'accent-blue-500' : ''}`}
                    aria-valuemin={50}
                    aria-valuemax={100}
                    aria-valuenow={scaleDraftPercent}
                    aria-label="Form scale"
                  />
                  <span className={`w-11 text-right text-xs tabular-nums ${sidebarText}`} style={{ fontWeight: 600 }}>
                    {scaleDraftPercent}%
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setEntryFormScale(scaleDraftPercent / 100);
                      setSettingsOpen(false);
                    }}
                    className={`flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg text-white transition-colors ${isDarkMode
                        ? 'bg-emerald-600 hover:bg-emerald-500'
                        : 'bg-emerald-500 hover:bg-emerald-600'
                      }`}
                    title="Apply scale to PR/PO forms"
                    aria-label="Apply form scale"
                  >
                    <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                  </button>
                </div>
                <p className={`mt-3 text-[10px] ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`}>
                  Applied slider: {Math.round(entryFormScale * 100)}%. Visual scale:{' '}
                  {(entryFormScale * ENTRY_FORM_BASE_SCALE * 100).toFixed(0)}% (slider × fixed {ENTRY_FORM_BASE_SCALE}× base).
                </p>
              </div>

              <div className="flex min-w-0 justify-center lg:justify-start lg:pt-0 lg:overflow-hidden">
                <EntryFormScalePreview
                  isDark={isDarkMode}
                  scale={(scaleDraftPercent / 100) * ENTRY_FORM_BASE_SCALE}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
