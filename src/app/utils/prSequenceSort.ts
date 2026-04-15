/**
 * Numeric sort key from Purchase Request No. last segment (e.g. 2026-04-003 → 3).
 * Rows without a parseable number sort last.
 */
export function prRequestSequenceKey(prNo: string | null | undefined): number {
  const s = (prNo ?? '').trim().replace(/\s+/g, '');
  if (!s) return Number.MAX_SAFE_INTEGER;
  const full = s.match(/^(\d{4})-(\d{2})-(\d{3})$/);
  if (full) return parseInt(full[3], 10);
  const digits = s.replace(/\D/g, '');
  if (digits.length >= 3) return parseInt(digits.slice(-3), 10);
  if (digits.length > 0) return parseInt(digits, 10);
  return Number.MAX_SAFE_INTEGER;
}

/**
 * PO table stores PR ref as 3-digit seq (or full YYYY-MM-NNN); same numeric order as PR.
 */
export function poPurchaseRequestSequenceKey(pr: string | null | undefined): number {
  const s = (pr ?? '').trim().replace(/\s+/g, '');
  if (!s) return Number.MAX_SAFE_INTEGER;
  const full = s.match(/^(\d{4})-(\d{2})-(\d{3})$/);
  if (full) return parseInt(full[3], 10);
  const digits = s.replace(/\D/g, '');
  if (!digits) return Number.MAX_SAFE_INTEGER;
  const n = parseInt(digits.slice(-3), 10);
  return Number.isFinite(n) ? n : Number.MAX_SAFE_INTEGER;
}
