import React, { useEffect, useState } from 'react';
import { ArrowLeft, PhilippinePeso, TrendingUp, FileText, Pencil, ChevronRight } from 'lucide-react';
import { useApp, normalizeOfficeName, PREntry } from '../context/AppContext';
import { BudgetModal } from './BudgetModal';
import { AddOfficeModal } from './AddOfficeModal';
import { DeleteOfficeModal } from './DeleteOfficeModal';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';

interface Props {
  isDark: boolean;
  resetKey?: number;
}

function formatCurrency(n: number) {
  if (n >= 1_000_000) return '₱' + (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 1_000) return '₱' + (n / 1_000).toFixed(1) + 'K';
  return '₱' + n.toLocaleString('en-PH', { minimumFractionDigits: 2 });
}

function formatFull(n: number) {
  return '₱' + n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatWhole(n: number) {
  return '₱' + n.toLocaleString('en-PH', { maximumFractionDigits: 0 });
}

/** Readable % when spend is tiny vs a huge budget (avoids everything showing 0.0%). */
function formatBudgetPercent(pct: number): string {
  if (!Number.isFinite(pct) || pct <= 0) return '0';
  if (pct >= 99.995) return pct >= 100 ? '100' : pct.toFixed(2);
  if (pct >= 10) return pct.toFixed(1);
  if (pct >= 0.1) return pct.toFixed(2);
  if (pct >= 0.01) return pct.toFixed(3);
  if (pct >= 0.0001) return pct.toFixed(4);
  return pct.toExponential(2);
}

/** Bar fill width: real %, but at least a sliver when there is any spend so the bar is not empty. */
function progressBarDisplayWidthPct(pct: number, hasSpend: boolean): number {
  if (pct <= 0) return hasSpend ? 0.6 : 0;
  return Math.min(100, Math.max(pct, hasSpend && pct < 1 ? 1.2 : pct));
}

const COLORS = [
  '#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444',
  '#06b6d4', '#84cc16', '#f97316', '#ec4899', '#6366f1',
  '#14b8a6', '#a855f7', '#22c55e', '#eab308', '#0ea5e9', '#d946ef'
];

function toAmount(n: unknown): number {
  const x = typeof n === 'number' ? n : Number(n);
  return Number.isFinite(x) ? x : 0;
}

function getBudgetForOffice(officeBudgets: Record<string, number>, office: string) {
  const target = normalizeOfficeName(office);
  for (const [k, v] of Object.entries(officeBudgets)) {
    if (normalizeOfficeName(k) === target) return toAmount(v);
  }
  return 0;
}

type BudgetPieRow = {
  key: string;
  name: string;
  fullLabel: string;
  value: number;
  color: string;
};

/** One pie slice per PR with amount &gt; 0, labeled by remarks (fallback: PR no. / id). */
function buildSpentSlicesByPr(entries: PREntry[]): BudgetPieRow[] {
  return entries
    .filter(e => toAmount(e.amount) > 0)
    .map((e, i) => {
      const raw = e.remarks?.trim() || '';
      const ref = e.purchaseRequestNo?.trim() || e.purchaseOrderNo?.trim() || e.id.slice(0, 8);
      const fullLabel = raw ? raw : `(No remarks) · ${ref}`;
      return {
        key: e.id,
        name: fullLabel.length > 42 ? `${fullLabel.slice(0, 39)}…` : fullLabel,
        fullLabel,
        value: toAmount(e.amount),
        color: COLORS[i % COLORS.length],
      };
    });
}

function OfficeDetail({
  office,
  isDark,
  onBack,
  onEditBudgets,
}: {
  office: string;
  isDark: boolean;
  onBack: () => void;
  onEditBudgets: () => void;
}) {
  const { prEntries, officeBudgets } = useApp();
  const officeNorm = normalizeOfficeName(office);
  const officePREntries = prEntries.filter(e => normalizeOfficeName(e.endUser) === officeNorm);
  const totalSpent = officePREntries.reduce((s, e) => s + toAmount(e.amount), 0);
  const budget = getBudgetForOffice(officeBudgets, office);
  const remaining = budget - totalSpent;
  const pct = budget > 0 ? Math.min(100, (totalSpent / budget) * 100) : 0;
  const remainingPct = budget > 0 ? Math.max(0, Math.min(100, 100 - pct)) : 0;
  const hasSpend = totalSpent > 0;
  /** Log scale when spend would be invisible next to budget on a linear axis */
  const useLogOverview = budget > 0 && hasSpend && budget / totalSpent > 50;

  const overviewData = [
    { name: 'Annual Budget', value: Math.max(0, budget) },
    { name: 'Spent', value: Math.max(0, totalSpent) },
    { name: 'Remaining', value: Math.max(0, remaining) },
  ];
  const overviewLogData = [
    { name: 'Annual Budget', value: Math.max(1, budget) },
    { name: 'Spent', value: Math.max(1, totalSpent) },
    { name: 'Remaining', value: Math.max(1, remaining) },
  ];

  const spentValue = Math.max(0, totalSpent);
  const remainingValue = Math.max(0, remaining);
  const spentSlices = buildSpentSlicesByPr(officePREntries);
  const pieDistribution: BudgetPieRow[] = [
    ...spentSlices,
    ...(remainingValue > 0
      ? [{
        key: 'remaining',
        name: 'Remaining',
        fullLabel: 'Remaining budget',
        value: remainingValue,
        color: '#22c55e',
      }]
      : []),
  ];
  const pieTotal = pieDistribution.reduce((s, d) => s + d.value, 0);
  const pieEmpty = pieTotal <= 0;
  const labeledPieKeys = new Set(
    [
      ...pieDistribution
        .filter(d => d.key !== 'remaining')
        .sort((a, b) => b.value - a.value)
        .slice(0, 4)
        .map(d => d.key),
      ...(pieDistribution.some(d => d.key === 'remaining') ? ['remaining'] : []),
    ],
  );

  const card = isDark ? 'bg-gray-800 border-gray-700' : 'bg-white/40 backdrop-blur-md border-white/50';
  const text = isDark ? 'text-gray-100' : 'text-gray-800';
  const subtext = isDark ? 'text-gray-400' : 'text-gray-500';

  return (
    <div>
      <button onClick={onBack} className={`flex items-center gap-2 mb-6 text-sm transition-colors ${isDark ? 'text-gray-400 hover:text-gray-200' : 'text-gray-500 hover:text-gray-800'}`}>
        <ArrowLeft className="w-4 h-4" /> Back to Dashboard
      </button>

      <h2 className={`text-2xl mb-1 ${text}`} style={{ fontWeight: 700 }}>{office}</h2>
      <p className={`text-sm mb-6 ${subtext}`}>Budget & Spending Overview</p>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className={`rounded-2xl border p-4 ${card}`}>
          <div className="flex items-start justify-between">
            <p className={`text-xs ${subtext}`} style={{ fontWeight: 600 }}>Annual Budget</p>
            <button
              type="button"
              onClick={onEditBudgets}
              className={`${isDark ? 'text-gray-400 hover:text-gray-200' : 'text-gray-500 hover:text-gray-800'} transition-colors`}
              title="Edit budgets"
            >
              <Pencil className="w-4 h-4" />
            </button>
          </div>
          <p className="text-2xl mt-2" style={{ fontWeight: 800, color: '#2563eb' }}>{formatWhole(budget)}</p>
        </div>

        <div className={`rounded-2xl border p-4 ${card}`}>
          <p className={`text-xs ${subtext}`} style={{ fontWeight: 600 }}>Total Spent</p>
          <p className="text-2xl mt-2" style={{ fontWeight: 800, color: '#7c3aed' }}>{formatWhole(totalSpent)}</p>
          <p className={`text-xs mt-1 ${subtext}`}>{budget > 0 ? `${formatBudgetPercent(pct)}% of budget` : 'No budget set'}</p>
        </div>

        <div className={`rounded-2xl border p-4 ${card}`}>
          <p className={`text-xs ${subtext}`} style={{ fontWeight: 600 }}>Remaining</p>
          <p className="text-2xl mt-2" style={{ fontWeight: 800, color: remaining >= 0 ? '#16a34a' : '#ef4444' }}>{formatWhole(Math.max(0, remaining))}</p>
          <p className={`text-xs mt-1 ${subtext}`}>{budget > 0 ? `${formatBudgetPercent(remainingPct)}% of budget left` : ''}</p>
        </div>
      </div>

      {/* Progress */}
      <div className={`rounded-2xl border p-5 mb-6 ${card}`}>
        <p className={`text-sm mb-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`} style={{ fontWeight: 700 }}>Budget Usage</p>
        {budget > 0 && hasSpend && pct < 0.1 && (
          <p className={`text-xs mb-2 ${subtext}`}>
            Spent is a very small share of this budget; the bar shows a minimum sliver so you can see activity. Actual: {formatWhole(totalSpent)} ({formatBudgetPercent(pct)}% of {formatWhole(budget)}).
          </p>
        )}
        <div className={`h-10 rounded-full ${isDark ? 'bg-gray-700/70' : 'bg-gray-100'} overflow-hidden relative`}>
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${progressBarDisplayWidthPct(pct, hasSpend)}%`,
              background: remaining < 0 ? '#ef4444' : '#6366f1',
            }}
          />
          <div className="absolute inset-0 flex items-center justify-center px-2 text-center">
            <span className={`text-xs ${isDark ? 'text-gray-100' : 'text-gray-700'}`} style={{ fontWeight: 800 }}>
              {budget > 0
                ? `${formatBudgetPercent(pct)}% used (${formatWhole(totalSpent)} / ${formatWhole(budget)})`
                : '0%'}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Budget Overview */}
        <div className={`rounded-2xl border p-5 ${card}`}>
          <p className={`text-sm mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`} style={{ fontWeight: 700 }}>Budget Overview</p>
          {useLogOverview && (
            <p className={`text-xs mb-3 ${subtext}`}>Log scale (₱) so spending stays visible next to a large budget.</p>
          )}
          {!useLogOverview && (
            <p className={`text-xs mb-3 ${subtext}`}>Amounts in Philippine pesos (₱).</p>
          )}
          <ResponsiveContainer width="100%" height={240}>
            <BarChart
              data={useLogOverview ? overviewLogData : overviewData}
              margin={{ top: 10, right: 10, bottom: 18, left: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#374151' : '#e5e7eb'} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: isDark ? '#9ca3af' : '#6b7280' }} angle={-10} textAnchor="end" />
              <YAxis
                scale={useLogOverview ? 'log' : 'auto'}
                domain={useLogOverview ? [1, 'auto'] : [0, 'auto']}
                allowDataOverflow={useLogOverview}
                tick={{ fontSize: 11, fill: isDark ? '#9ca3af' : '#6b7280' }}
                tickFormatter={(v: number) => formatCurrency(v)}
              />
              <Tooltip
                formatter={(_v: number, _n: string, item: { payload?: { name?: string } }) => {
                  const label = item?.payload?.name;
                  const raw =
                    label === 'Annual Budget' ? budget
                    : label === 'Spent' ? totalSpent
                    : label === 'Remaining' ? Math.max(0, remaining)
                    : 0;
                  return [formatWhole(raw), label ?? ''];
                }}
                contentStyle={{ background: isDark ? '#1f2937' : 'rgba(255,255,255,0.95)', border: 'none', borderRadius: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.15)' }}
                labelStyle={{ color: isDark ? '#f3f4f6' : '#1f2937', fontWeight: 700 }}
              />
              <Bar dataKey="value" fill="#6366f1" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Budget Distribution — one slice per PR (remarks); green = remaining budget */}
        <div className={`rounded-2xl border p-5 ${card}`}>
          <p className={`text-sm mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`} style={{ fontWeight: 700 }}>Budget Distribution</p>
          <p className={`text-xs mb-3 ${subtext}`}>
            Each colored slice is spending from a PR (label = remarks). Green is remaining budget.
          </p>
          {pieEmpty ? (
            <div className={`h-[280px] flex items-center justify-center ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              No budget/spending data yet
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={320}>
              <PieChart margin={{ top: 8, right: 48, bottom: 8, left: 48 }}>
                <Pie
                  data={pieDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="46%"
                  outerRadius={74}
                  innerRadius={0}
                  minAngle={1}
                  paddingAngle={pieDistribution.length > 1 ? 0.4 : 0}
                  labelLine={false}
                  label={(props: {
                    cx: number; cy: number; midAngle: number; outerRadius: number;
                    name: string; value: number; payload?: BudgetPieRow;
                  }) => {
                    const { cx, cy, midAngle, outerRadius, name, value, payload } = props;
                    if (value == null || Number(value) <= 0 || !Number.isFinite(cx)) return null;
                    const key = payload?.key ?? '';
                    if (key && !labeledPieKeys.has(key)) return null;
                    const RADIAN = Math.PI / 180;
                    const sin = Math.sin(-RADIAN * midAngle);
                    const cos = Math.cos(-RADIAN * midAngle);
                    const tx = cx + (outerRadius + 28) * cos;
                    const ty = cy + (outerRadius + 28) * sin;
                    const anchor = tx > cx ? 'start' : 'end';
                    const full = payload?.fullLabel ?? name;
                    const share = pieTotal > 0 ? (Number(value) / pieTotal) * 100 : 0;
                    const mainFill = payload?.key === 'remaining' ? '#4ade80' : (isDark ? '#e5e7eb' : '#1f2937');
                    return (
                      <text
                        x={tx}
                        y={ty}
                        textAnchor={anchor}
                        dominantBaseline="middle"
                        fill={mainFill}
                        fontSize={10}
                        fontWeight={600}
                      >
                        <tspan x={tx} dy="-0.15em">
                          {payload?.key === 'remaining' ? 'Remaining' : 'Spent'}
                        </tspan>
                        <tspan
                          x={tx}
                          dy="1.15em"
                          fill={isDark ? '#9ca3af' : '#6b7280'}
                          fontSize={9}
                          fontWeight={700}
                        >
                          {formatBudgetPercent(share)}%
                        </tspan>
                      </text>
                    );
                  }}
                >
                  {pieDistribution.map((d) => (
                    <Cell key={d.key} fill={d.color} stroke={isDark ? '#111827' : '#fff'} strokeWidth={1} />
                  ))}
                </Pie>
                <Legend
                  verticalAlign="bottom"
                  height={48}
                  wrapperStyle={{ fontSize: 10, paddingTop: 4 }}
                  iconType="circle"
                  iconSize={10}
                  formatter={(value: any, item: any) => {
                    const label = String(value ?? '');
                    const row = (item?.payload ?? item) as BudgetPieRow | undefined;
                    const share = pieTotal > 0 ? (toAmount(row?.value) / pieTotal) * 100 : 0;
                    const short = label.length > 24 ? `${label.slice(0, 21)}…` : label;
                    return `${short} (${formatBudgetPercent(share)}%)`;
                  }}
                />
                <Tooltip
                  formatter={(v: number, _n, item: { payload?: BudgetPieRow }) => {
                    const row = item?.payload;
                    const lines = row?.fullLabel ?? '';
                    return [formatWhole(v), lines ? `${lines}` : 'Amount'];
                  }}
                  contentStyle={{
                    background: isDark ? '#1f2937' : 'rgba(255,255,255,0.98)',
                    border: 'none',
                    borderRadius: '12px',
                    boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
                    maxWidth: 280,
                  }}
                  labelStyle={{ color: isDark ? '#f3f4f6' : '#1f2937', fontWeight: 700, marginBottom: 4 }}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}

export function Dashboard({ isDark, resetKey = 0 }: Props) {
  const { prEntries, officeBudgets, offices } = useApp();
  const [selectedOffice, setSelectedOffice] = useState<string | null>(null);
  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const [budgetModalOffice, setBudgetModalOffice] = useState<string | null>(null);
  const [showAddOfficeModal, setShowAddOfficeModal] = useState(false);
  const [showDeleteOfficeModal, setShowDeleteOfficeModal] = useState(false);

  useEffect(() => {
    setSelectedOffice(null);
    setShowBudgetModal(false);
    setBudgetModalOffice(null);
  }, [resetKey]);

  const officeData = offices.map((office, i) => {
    const k = normalizeOfficeName(office);
    const spent = prEntries.filter(e => normalizeOfficeName(e.endUser) === k).reduce((s, e) => s + toAmount(e.amount), 0);
    const budget = getBudgetForOffice(officeBudgets, office);
    const rawPct = budget > 0 ? (spent / budget) * 100 : 0;
    const pctCapped = budget > 0 ? Math.min(100, rawPct) : 0;
    return {
      office,
      spent,
      budget,
      rawPct,
      pctCapped,
      hasSpend: spent > 0,
      color: COLORS[i % COLORS.length],
    };
  });

  const totalBudget = officeData.reduce((s, o) => s + o.budget, 0);
  const totalSpent = officeData.reduce((s, o) => s + o.spent, 0);

  const pieData = officeData.filter(o => o.spent > 0).map(o => ({ name: o.office, value: o.spent, color: o.color }));

  const card = isDark ? 'bg-gray-800 border-gray-700' : 'bg-white/30 backdrop-blur-md border-white/50';
  const text = isDark ? 'text-gray-100' : 'text-gray-800';
  const subtext = isDark ? 'text-gray-400' : 'text-gray-500';

  return (
    <div>
      {selectedOffice ? (
        <OfficeDetail
          office={selectedOffice}
          isDark={isDark}
          onBack={() => setSelectedOffice(null)}
          onEditBudgets={() => {
            setBudgetModalOffice(selectedOffice);
            setShowBudgetModal(true);
          }}
        />
      ) : (
        <>
          {/* Header */}
          <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
            <div>
              <h2 className={`text-2xl ${text}`} style={{ fontWeight: 700 }}>Budget Dashboard</h2>
              <p className={`text-sm ${subtext}`}>Office spending & budget overview</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowAddOfficeModal(true)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-sm transition-colors ${isDark ? 'border-gray-700 text-gray-200 hover:bg-gray-800' : 'border-white/60 text-gray-700 hover:bg-white/60 bg-white/20 backdrop-blur-md'}`}
                style={{ fontWeight: 600 }}
              >
                Add Office
              </button>
              <button
                onClick={() => setShowDeleteOfficeModal(true)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-sm transition-colors ${isDark ? 'border-gray-700 text-red-300 hover:bg-gray-800' : 'border-white/60 text-red-600 hover:bg-white/60 bg-white/20 backdrop-blur-md'}`}
                style={{ fontWeight: 600 }}
                title="Delete an office"
              >
                Delete Office
              </button>
              <button
                onClick={() => {
                  setBudgetModalOffice(null);
                  setShowBudgetModal(true);
                }}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-white text-sm"
                style={{ fontWeight: 600, background: 'linear-gradient(135deg, #10b981, #059669)', boxShadow: '0 4px 12px rgba(16,185,129,0.35)' }}
              >
                <PhilippinePeso className="w-4 h-4" /> Set Annual Budgets
              </button>
            </div>
          </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Budget', value: formatFull(totalBudget), icon: <PhilippinePeso className="w-5 h-5" />, color: 'text-blue-500', bg: isDark ? 'bg-blue-900/30' : 'bg-blue-50/60' },
          { label: 'Total Spent', value: formatFull(totalSpent), icon: <TrendingUp className="w-5 h-5" />, color: 'text-red-400', bg: isDark ? 'bg-red-900/30' : 'bg-red-50/60' },
          { label: 'Remaining', value: formatFull(Math.max(0, totalBudget - totalSpent)), icon: <PhilippinePeso className="w-5 h-5" />, color: 'text-green-500', bg: isDark ? 'bg-green-900/30' : 'bg-green-50/60' },
          { label: 'PR Transactions', value: prEntries.length.toString(), icon: <FileText className="w-5 h-5" />, color: 'text-purple-500', bg: isDark ? 'bg-purple-900/30' : 'bg-purple-50/60' },
        ].map(s => (
          <div key={s.label} className={`rounded-2xl border p-4 ${card} ${s.bg}`}>
            <div className={`mb-2 ${s.color}`}>{s.icon}</div>
            <p className={`text-xs mb-1 ${subtext}`}>{s.label}</p>
            <p className={`text-base ${text}`} style={{ fontWeight: 700 }}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Charts row */}
      {pieData.length > 0 && (
        <div className={`rounded-2xl border p-5 mb-6 ${card}`}>
          <p className={`text-sm mb-4 ${text}`} style={{ fontWeight: 600 }}>Spending Distribution by Office</p>
          <div className="flex flex-col lg:flex-row items-center gap-4">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={officeData.slice(0, 8).map(o => ({ name: o.office.length > 8 ? o.office.slice(0, 8) + '..' : o.office, spent: o.spent, budget: o.budget }))} margin={{ top: 5, right: 10, bottom: 20, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#374151' : '#e5e7eb'} />
                <XAxis dataKey="name" tick={{ fontSize: 9, fill: isDark ? '#9ca3af' : '#6b7280' }} angle={-15} textAnchor="end" />
                <YAxis tick={{ fontSize: 10, fill: isDark ? '#9ca3af' : '#6b7280' }} tickFormatter={v => formatCurrency(v)} />
                <Tooltip
                  formatter={(v: number, name: string) => [formatFull(v), name === 'spent' ? 'Spent' : 'Budget']}
                  contentStyle={{ background: isDark ? '#1f2937' : 'rgba(255,255,255,0.95)', border: 'none', borderRadius: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.15)' }}
                  labelStyle={{ color: isDark ? '#f3f4f6' : '#1f2937', fontWeight: 600 }}
                />
                <Bar dataKey="budget" fill={isDark ? '#374151' : '#e5e7eb'} radius={[4, 4, 0, 0]} name="Budget" />
                <Bar dataKey="spent" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Spent" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Office grid — annual budget limiter per office (PR spend vs annual budget) */}
      <div className="mb-2">
        <p className={`text-sm ${text}`} style={{ fontWeight: 700 }}>Offices & annual budget</p>
        <p className={`text-xs mt-0.5 ${subtext}`}>Each bar compares PR spending to that office’s annual budget.</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {officeData.map(({ office, spent, budget, rawPct, pctCapped, hasSpend, color }) => {
          const overBudget = budget > 0 && spent > budget;
          const barW = budget > 0 ? progressBarDisplayWidthPct(pctCapped, hasSpend) : 0;
          const barColor = budget <= 0
            ? 'transparent'
            : overBudget || rawPct >= 100
              ? '#ef4444'
              : rawPct >= 80
                ? '#f59e0b'
                : color;
          return (
            <button
              key={office}
              onClick={() => setSelectedOffice(office)}
              className={`rounded-2xl border p-4 text-left transition-all hover:scale-[1.02] hover:shadow-xl ${card}`}
              style={{ boxShadow: isDark ? '0 4px 15px rgba(0,0,0,0.2)' : '0 4px 15px rgba(0,0,0,0.05)' }}>
              <div className="flex items-start justify-between mb-2">
                <div className="w-3 h-3 rounded-full mt-0.5 flex-shrink-0" style={{ background: color }} />
                <ChevronRight className={`w-4 h-4 ${isDark ? 'text-gray-500' : 'text-gray-400'}`} />
              </div>
              <p className={`text-xs mb-1 ${text}`} style={{ fontWeight: 600 }}>{office}</p>
              <p className={`text-sm mb-3 ${isDark ? 'text-blue-400' : 'text-blue-600'}`} style={{ fontWeight: 700 }}>
                Spent {formatWhole(spent)}
              </p>
              {budget > 0 ? (
                <div className="space-y-1.5">
                  <p className={`text-[10px] ${subtext}`} style={{ fontWeight: 600 }}>Annual budget usage</p>
                  {budget > 0 && hasSpend && rawPct < 0.1 && (
                    <p className={`text-[10px] leading-snug ${subtext}`}>
                      Small share of budget; bar shows a sliver so activity is visible.
                    </p>
                  )}
                  <div className={`h-9 rounded-full ${isDark ? 'bg-gray-700/70' : 'bg-gray-100'} overflow-hidden relative`}>
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${barW}%`, background: barColor }}
                    />
                    <div className="absolute inset-0 flex items-center justify-center px-2 text-center pointer-events-none">
                      <span className={`text-[10px] leading-tight ${isDark ? 'text-gray-100' : 'text-gray-800'}`} style={{ fontWeight: 800 }}>
                        {formatBudgetPercent(rawPct)}% · {formatWhole(spent)} / {formatWhole(budget)}
                      </span>
                    </div>
                  </div>
                  {overBudget && (
                    <p className={`text-[10px] font-semibold ${isDark ? 'text-red-300' : 'text-red-600'}`}>
                      Over annual budget by {formatWhole(spent - budget)}
                    </p>
                  )}
                </div>
              ) : (
                <p className={`text-xs ${subtext}`}>No annual budget set — use &quot;Set Annual Budgets&quot; above.</p>
              )}
            </button>
          );
        })}
      </div>
        </>
      )}

      {showBudgetModal && (
        <BudgetModal
          onClose={() => setShowBudgetModal(false)}
          isDark={isDark}
          officeFilter={budgetModalOffice}
        />
      )}
      {showAddOfficeModal && <AddOfficeModal onClose={() => setShowAddOfficeModal(false)} isDark={isDark} />}
      {showDeleteOfficeModal && <DeleteOfficeModal onClose={() => setShowDeleteOfficeModal(false)} isDark={isDark} />}
    </div>
  );
}