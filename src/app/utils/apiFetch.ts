import { apiBase } from './apiBase';

const BEARER_KEY = 'prs_bearer';

export function setApiBearerToken(token: string | null): void {
  if (typeof sessionStorage === 'undefined') return;
  if (token) sessionStorage.setItem(BEARER_KEY, token);
  else sessionStorage.removeItem(BEARER_KEY);
}

/** Same-origin or `VITE_API_BASE_URL` + path; cookies + optional Bearer for cross-origin (mobile). */
export function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  const base = apiBase();
  const url = path.startsWith('http') ? path : `${base}${path.startsWith('/') ? path : `/${path}`}`;
  const headers = new Headers(init?.headers);
  if (typeof sessionStorage !== 'undefined') {
    const t = sessionStorage.getItem(BEARER_KEY);
    if (t) headers.set('Authorization', `Bearer ${t}`);
  }
  return fetch(url, { ...init, headers, credentials: 'include' });
}
