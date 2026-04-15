/** Row types that carry calendar month/year for limit tracking. */
type MonthYearRow = { year: number; month: number };

/**
 * Pick the year/month the PR/PO tables and footer bars should use for monthly limits.
 * PR and PO each use their own cap for that period (not a combined pool).
 * - "All": bar reflects the current calendar month (table still lists every row).
 * - Specific month: prefer the current calendar year if any PR/PO exists for that month+year;
 *   otherwise use the latest year that has data (so the bar matches visible rows).
 */
export function resolveTableBudgetPeriod(
  selectedMonth: number | 'All',
  prEntries: MonthYearRow[],
  poEntries: MonthYearRow[],
): { year: number; month: number } {
  const now = new Date();
  const currentY = now.getFullYear();
  const currentM = now.getMonth() + 1;
  if (selectedMonth === 'All') {
    return { year: currentY, month: currentM };
  }
  const withMonth = [...prEntries, ...poEntries].filter((e) => e.month === selectedMonth);
  if (withMonth.length === 0) {
    return { year: currentY, month: selectedMonth };
  }
  const inCurrentYear = withMonth.filter((e) => e.year === currentY);
  const year = inCurrentYear.length > 0 ? currentY : Math.max(...withMonth.map((e) => e.year));
  return { year, month: selectedMonth };
}

/** Bar width is capped at 100%; labels can show true % when over limit. */
export function usageDisplay(targetSpent: number, targetLimit: number): {
  barWidthPct: number;
  labelUsedPct: number;
  remainingPct: number;
} {
  if (!(targetLimit > 0) || !Number.isFinite(targetSpent) || !Number.isFinite(targetLimit)) {
    return { barWidthPct: 0, labelUsedPct: 0, remainingPct: 0 };
  }
  const raw = (targetSpent / targetLimit) * 100;
  return {
    barWidthPct: Math.min(100, Math.max(0, raw)),
    labelUsedPct: raw,
    remainingPct: Math.max(0, 100 - raw),
  };
}
