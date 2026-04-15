import type { NextFunction, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { SignJWT, jwtVerify } from 'jose';
import { prisma } from './db';

export const AUTH_COOKIE = 'prs_session';
const BCRYPT_ROUNDS = 12;
const JWT_EXPIRY = '7d';

/** New accounts allowed unless explicitly disabled (`ALLOW_SIGNUP=false`). */
export function signupAllowed(): boolean {
  return process.env.ALLOW_SIGNUP !== 'false';
}

function jwtSecretKey(): Uint8Array {
  const s = process.env.JWT_SECRET?.trim();
  const fallback = 'dev-only-insecure-jwt-secret-min-32-chars!!';
  const use = s && s.length >= 32 ? s : fallback;
  if ((!s || s.length < 32) && process.env.NODE_ENV === 'production') {
    // eslint-disable-next-line no-console
    console.warn(
      '[auth] JWT_SECRET missing or shorter than 32 characters — using a built-in key so local login works. Set JWT_SECRET in .env for real deployments.',
    );
  } else if (!s && process.env.NODE_ENV !== 'production') {
    // eslint-disable-next-line no-console
    console.warn('[auth] JWT_SECRET not set; using insecure dev default');
  }
  return new TextEncoder().encode(use);
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_ROUNDS);
}

/** Bcrypt verify, or legacy plaintext match (upgrade on login). */
export async function verifyStoredPassword(
  stored: string,
  plain: string,
): Promise<{ ok: boolean; needsRehash: boolean }> {
  if (stored.startsWith('$2a$') || stored.startsWith('$2b$') || stored.startsWith('$2y$')) {
    const ok = await bcrypt.compare(plain, stored);
    return { ok, needsRehash: false };
  }
  if (stored === plain) return { ok: true, needsRehash: true };
  return { ok: false, needsRehash: false };
}

export async function signSessionToken(userId: string, email: string): Promise<string> {
  const key = jwtSecretKey();
  return new SignJWT({ email })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(JWT_EXPIRY)
    .sign(key);
}

export async function verifySessionToken(token: string): Promise<{ sub: string; email: string }> {
  const key = jwtSecretKey();
  const { payload } = await jwtVerify(token, key);
  const sub = payload.sub;
  const email = typeof payload.email === 'string' ? payload.email : '';
  if (!sub) throw new Error('Invalid token');
  return { sub, email };
}

/** Default false so sessions work on office HTTP/LAN; set COOKIE_SECURE=true behind HTTPS. */
function cookieSecure(): boolean {
  if (process.env.COOKIE_SECURE === 'true') return true;
  if (process.env.COOKIE_SECURE === 'false') return false;
  return false;
}

export function setAuthCookie(res: Response, token: string): void {
  res.cookie(AUTH_COOKIE, token, {
    httpOnly: true,
    secure: cookieSecure(),
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(AUTH_COOKIE, {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: cookieSecure(),
  });
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  void (async () => {
    try {
      const header = req.headers.authorization;
      const bearer =
        typeof header === 'string' && header.startsWith('Bearer ') ? header.slice(7).trim() : '';
      const token = req.cookies?.[AUTH_COOKIE] || bearer || '';
      if (!token) {
        res.status(401).json({ message: 'Unauthorized' });
        return;
      }
      const { sub } = await verifySessionToken(token);
      const user = await prisma.user.findUnique({
        where: { id: sub },
        select: { id: true, username: true, email: true },
      });
      if (!user) {
        res.status(401).json({ message: 'Unauthorized' });
        return;
      }
      req.authUser = user;
      next();
    } catch {
      res.status(401).json({ message: 'Unauthorized' });
    }
  })();
}
