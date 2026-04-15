/** Display number with comma thousands separators (e.g. 1,234.56). */
export function formatAmountFromNumber(n: number): string {
  if (!Number.isFinite(n)) return '';
  return n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

/** Parse amount string that may include commas. */
export function parseAmountString(s: string): number {
  const cleaned = s.replace(/,/g, '').trim();
  if (cleaned === '' || cleaned === '.') return NaN;
  return Number(cleaned);
}

/**
 * Formats user input with commas every three digits (thousands) while typing.
 * Allows one decimal point and up to two decimal places.
 */
export function formatAmountTyping(raw: string): string {
  const s = raw.replace(/,/g, '');
  if (s === '') return '';

  const dot = s.indexOf('.');
  let intPart: string;
  let decPart: string;

  if (dot === -1) {
    intPart = s.replace(/\D/g, '');
    decPart = '';
  } else {
    intPart = s.slice(0, dot).replace(/\D/g, '');
    decPart = s.slice(dot + 1).replace(/\D/g, '').slice(0, 2);
  }

  if (dot === 0 && intPart === '') {
    if (decPart === '') return '.';
    return `0.${decPart}`;
  }

  if (intPart === '' && dot !== -1 && decPart === '') {
    return '.';
  }

  const intFormatted = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  if (dot !== -1) {
    return decPart !== '' ? `${intFormatted}.${decPart}` : `${intFormatted}.`;
  }
  return intFormatted;
}
