export function sanitizeCurrencyInput(raw: string): string {
  // Keep digits + at most one dot, no minus sign.
  const s = String(raw ?? '');
  let out = '';
  let dotUsed = false;
  for (const ch of s) {
    if (ch >= '0' && ch <= '9') out += ch;
    else if (ch === '.' && !dotUsed) {
      out += '.';
      dotUsed = true;
    }
  }
  return out;
}

export function formatWithCommas(value: string): string {
  const s = sanitizeCurrencyInput(value);
  if (!s) return '';
  const [intRaw, decRaw] = s.split('.');
  const intPart = (intRaw || '').replace(/^0+(?=\d)/, ''); // trim leading zeros but keep single 0
  const withCommas = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',') || '0';
  if (decRaw == null) return withCommas;
  return `${withCommas}.${decRaw}`;
}

export function parseCurrencyToNumber(value: string): number {
  const s = sanitizeCurrencyInput(value);
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}

