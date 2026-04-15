const KEY_PR = 'prs_lastPrEntry';
const KEY_PO = 'prs_lastPoEntry';
const KEY_PR_DOC_DRAFT = 'prs_prDocDraft';
const KEY_PO_PR_DRAFT = 'prs_poPurchaseRequestDraft';

export interface LastPrEntrySnapshot {
  purchaseOrderNo: string;
  purchaseRequestNo: string;
  remarks: string;
  amount: string;
  endUser: string;
  dateRecorded: string;
  timeRecorded: string;
}

export interface LastPoEntrySnapshot {
  description: string;
  activity: string;
  purchaseRequestNo: string;
  amount: string;
  endUser: string;
  dateRecorded: string;
  timeRecorded: string;
}

function safeParse<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function loadLastPrEntry(): LastPrEntrySnapshot | null {
  return safeParse<LastPrEntrySnapshot>(localStorage.getItem(KEY_PR));
}

export function saveLastPrEntry(snapshot: LastPrEntrySnapshot) {
  localStorage.setItem(KEY_PR, JSON.stringify(snapshot));
}

export function loadLastPoEntry(): LastPoEntrySnapshot | null {
  return safeParse<LastPoEntrySnapshot>(localStorage.getItem(KEY_PO));
}

export function saveLastPoEntry(snapshot: LastPoEntrySnapshot) {
  localStorage.setItem(KEY_PO, JSON.stringify(snapshot));
}

/** Last Purchase Order / Purchase Request numbers typed in New PR (persists without submit). */
export interface PrDocDraft {
  purchaseOrderNo: string;
  purchaseRequestNo: string;
}

export function loadPrDocDraft(): PrDocDraft | null {
  return safeParse<PrDocDraft>(localStorage.getItem(KEY_PR_DOC_DRAFT));
}

export function savePrDocDraft(draft: PrDocDraft) {
  localStorage.setItem(KEY_PR_DOC_DRAFT, JSON.stringify(draft));
}

/** Last PO Purchase Request No. sequence digits (e.g. "006"; persists without submit). */
export interface PoPrDraft {
  purchaseRequestNo: string;
}

export function loadPoPrDraft(): PoPrDraft | null {
  return safeParse<PoPrDraft>(localStorage.getItem(KEY_PO_PR_DRAFT));
}

export function savePoPrDraft(draft: PoPrDraft) {
  localStorage.setItem(KEY_PO_PR_DRAFT, JSON.stringify(draft));
}

/** Next YYYY-MM-NNN after the given full document number (increments sequence; rolls month/year if needed). */
export function nextDocParts(full: string): { year: string; month: string; seq: string } {
  const m = full.trim().match(/^(\d{4})-(\d{2})-(\d{3})$/);
  if (!m) {
    const y = new Date().getFullYear();
    const mo = new Date().getMonth() + 1;
    return { year: String(y), month: String(mo).padStart(2, '0'), seq: '001' };
  }
  let y = Number(m[1]);
  let mo = Number(m[2]);
  let seq = Number(m[3]) + 1;
  if (seq > 999) {
    seq = 1;
    mo += 1;
    if (mo > 12) {
      mo = 1;
      y += 1;
    }
  }
  return {
    year: String(y),
    month: String(mo).padStart(2, '0'),
    seq: String(seq).padStart(3, '0'),
  };
}
