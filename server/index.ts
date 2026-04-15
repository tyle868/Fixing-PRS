import './load-env';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
import { initializeDatabase, prisma } from './db';
import { exec } from 'node:child_process';
import { promisify } from 'node:util';
import {
  clearAuthCookie,
  hashPassword,
  requireAuth,
  setAuthCookie,
  signSessionToken,
  signupAllowed,
  verifyStoredPassword,
} from './auth';

const app = express();
const execAsync = promisify(exec);

const corsOriginsEnv = process.env.CORS_ORIGINS?.trim();
const defaultCorsOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://[::1]:5173',
  'http://localhost:5175',
  'http://127.0.0.1:5175',
  'http://[::1]:5175',
];
const corsOrigins = corsOriginsEnv
  ? corsOriginsEnv.split(',').map((o) => o.trim()).filter(Boolean)
  : defaultCorsOrigins;

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      if (corsOrigins.includes(origin)) return callback(null, true);
      callback(null, false);
    },
    credentials: true,
  }),
);
app.use(cookieParser());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

const signupSchema = z.object({
  username: z.string().trim().min(1),
  email: z.string().trim().email(),
  password: z.string().min(6),
});

app.post('/api/auth/signup', async (req, res) => {
  if (!signupAllowed()) {
    return res.status(403).json({ message: 'Registration is disabled' });
  }
  const parsed = signupSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Invalid input' });

  const { username, email, password } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (existing) return res.status(409).json({ message: 'Email already registered' });

  const hashed = await hashPassword(password);
  const user = await prisma.user.create({
    data: { username, email: email.toLowerCase(), password: hashed },
    select: { id: true, username: true, email: true },
  });

  const token = await signSessionToken(user.id, user.email);
  setAuthCookie(res, token);
  res.json({ user, token });
});

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

app.post('/api/auth/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: 'Invalid input' });
  }

  const { email, password } = parsed.data;
  const row = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
    select: { id: true, username: true, email: true, password: true },
  });

  if (!row) return res.status(401).json({ message: 'Invalid email or password' });

  const check = await verifyStoredPassword(row.password, password);
  if (!check.ok) return res.status(401).json({ message: 'Invalid email or password' });

  if (check.needsRehash) {
    await prisma.user.update({
      where: { id: row.id },
      data: { password: await hashPassword(password) },
    });
  }

  const token = await signSessionToken(row.id, row.email);
  setAuthCookie(res, token);
  res.json({
    user: { id: row.id, username: row.username, email: row.email },
    token,
  });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: req.authUser });
});

app.post('/api/auth/logout', (_req, res) => {
  clearAuthCookie(res);
  res.status(204).send();
});

const protectedApi = express.Router();
protectedApi.use(requireAuth);

// --- PR entries ---
function parseDocNo(input: string): { normalized: string; year: number; month: number; seq: number } | null {
  const cleaned = input.replace(/\s+/g, '');
  const m = cleaned.match(/^(\d{4})-(\d{2})-(\d{3})$/);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const seq = Number(m[3]);
  if (month < 1 || month > 12) return null;
  return { normalized: `${m[1]}-${m[2]}-${m[3]}`, year, month, seq };
}

async function getMonthlyLimitPair(
  year: number,
  month: number,
): Promise<{ prLimit: number; poLimit: number } | null> {
  const row = await prisma.monthlyPurchaseLimit.findUnique({
    where: { year_month: { year, month } },
    select: { prLimit: true, poLimit: true },
  });
  return row ?? null;
}

async function getPrMonthlySpent(year: number, month: number, excludeId?: string): Promise<number> {
  const agg = await prisma.pREntry.aggregate({
    _sum: { amount: true },
    where: {
      year,
      month,
      ...(excludeId ? { NOT: { id: excludeId } } : {}),
    },
  });
  return agg._sum.amount ?? 0;
}

async function getPoMonthlySpent(year: number, month: number, excludeId?: string): Promise<number> {
  const agg = await prisma.pOEntry.aggregate({
    _sum: { amount: true },
    where: {
      year,
      month,
      ...(excludeId ? { NOT: { id: excludeId } } : {}),
    },
  });
  return agg._sum.amount ?? 0;
}

const prCreateSchema = z.object({
  amount: z.number().positive(),
  endUser: z.string().trim().min(1),
  purchaseOrderNo: z.string().trim().min(1),
  purchaseRequestNo: z.string().trim().min(1),
  remarks: z.string().trim().optional(),
  status: z.enum(['Pending', 'Posted']).default('Pending'),
  createdAt: z.string().datetime().optional(),
});

protectedApi.get('/pr', async (_req, res) => {
  const items = await prisma.pREntry.findMany({ orderBy: { createdAt: 'asc' } });

  // Backfill new fields from legacy data where possible
  await Promise.all(items.map(async (row) => {
    if (row.purchaseRequestNo && row.purchaseOrderNo) return;

    const legacy = row.legacyPrNo ?? '';
    const parsed = parseDocNo(legacy) ?? null;
    const maybePurchaseRequestNo = row.purchaseRequestNo ?? (parsed?.normalized ?? null);
    const maybePurchaseOrderNo = row.purchaseOrderNo ?? null;

    if (!maybePurchaseRequestNo) return;
    try {
      await prisma.pREntry.update({
        where: { id: row.id },
        data: {
          purchaseRequestNo: maybePurchaseRequestNo,
          ...(maybePurchaseOrderNo ? { purchaseOrderNo: maybePurchaseOrderNo } : {}),
          month: parsed?.month ?? row.month,
          year: parsed?.year ?? row.year,
          remarks: row.remarks ?? row.description ?? null,
        },
      });
      row.purchaseRequestNo = maybePurchaseRequestNo;
      if (maybePurchaseOrderNo) row.purchaseOrderNo = maybePurchaseOrderNo;
      if (row.remarks == null && row.description) row.remarks = row.description;
    } catch {
      // ignore
    }
  }));

  res.json({ items });
});

protectedApi.post('/pr', async (req, res) => {
  const parsed = prCreateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Invalid input' });

  const prParsed = parseDocNo(parsed.data.purchaseRequestNo);
  const poParsed = parseDocNo(parsed.data.purchaseOrderNo);
  if (!prParsed || !poParsed) {
    return res.status(400).json({ message: 'Use format YYYY-MM-003 (example: 2026-03-003)' });
  }

  const [dupPRNo, dupPONo] = await Promise.all([
    prisma.pREntry.findFirst({ where: { purchaseRequestNo: prParsed.normalized }, select: { id: true } }),
    prisma.pREntry.findFirst({ where: { purchaseOrderNo: poParsed.normalized }, select: { id: true } }),
  ]);
  if (dupPRNo) return res.status(409).json({ message: 'Purchase Request No. already exists in PR table' });
  if (dupPONo) return res.status(409).json({ message: 'Purchase Order No. already exists in PR table' });

  const limits = await getMonthlyLimitPair(prParsed.year, prParsed.month);
  const prCap = limits?.prLimit ?? 0;
  if (prCap > 0) {
    const spent = await getPrMonthlySpent(prParsed.year, prParsed.month);
    const nextTotal = spent + parsed.data.amount;
    if (nextTotal > prCap) {
      return res.status(409).json({
        message: `PR monthly limit exceeded for ${prParsed.year}-${String(prParsed.month).padStart(2, '0')}. Limit: ${prCap.toLocaleString('en-PH')}, projected PR total: ${nextTotal.toLocaleString('en-PH')}`,
      });
    }
  }

  const item = await prisma.pREntry.create({
    data: {
      amount: parsed.data.amount,
      endUser: parsed.data.endUser,
      purchaseOrderNo: poParsed.normalized,
      purchaseRequestNo: prParsed.normalized,
      remarks: parsed.data.remarks ?? null,
      status: parsed.data.status,
      month: prParsed.month,
      year: prParsed.year,
      legacyPrNo: prParsed.normalized,
      description: null,
      activity: null,
      ...(parsed.data.createdAt ? { createdAt: new Date(parsed.data.createdAt) } : {}),
    },
  });
  res.status(201).json({ item });
});

protectedApi.patch('/pr/:id', async (req, res) => {
  const id = req.params.id;
  const patchSchema = prCreateSchema.partial().extend({
    status: z.enum(['Pending', 'Posted']).optional(),
  });
  const parsed = patchSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Invalid input' });

  try {
    const current = await prisma.pREntry.findUnique({
      where: { id },
      select: { id: true, amount: true, month: true, year: true },
    });
    if (!current) return res.status(404).json({ message: 'Not found' });

    const data: any = { ...parsed.data };
    if (typeof data.purchaseRequestNo === 'string') {
      const prParsed = parseDocNo(data.purchaseRequestNo);
      if (!prParsed) return res.status(400).json({ message: 'Invalid Purchase Request No. format' });
      data.purchaseRequestNo = prParsed.normalized;
      data.legacyPrNo = prParsed.normalized;
      data.month = prParsed.month;
      data.year = prParsed.year;
    }
    if (typeof data.purchaseOrderNo === 'string') {
      const poParsed = parseDocNo(data.purchaseOrderNo);
      if (!poParsed) return res.status(400).json({ message: 'Invalid Purchase Order No. format' });
      data.purchaseOrderNo = poParsed.normalized;
    }

    if (typeof data.purchaseRequestNo === 'string') {
      const exists = await prisma.pREntry.findFirst({
        where: { purchaseRequestNo: data.purchaseRequestNo, NOT: { id } },
        select: { id: true },
      });
      if (exists) return res.status(409).json({ message: 'Purchase Request No. already exists in PR table' });
    }
    if (typeof data.purchaseOrderNo === 'string') {
      const exists = await prisma.pREntry.findFirst({
        where: { purchaseOrderNo: data.purchaseOrderNo, NOT: { id } },
        select: { id: true },
      });
      if (exists) return res.status(409).json({ message: 'Purchase Order No. already exists in PR table' });
    }
    if (typeof data.createdAt === 'string') {
      data.createdAt = new Date(data.createdAt);
    }

    const nextMonth = typeof data.month === 'number' ? data.month : current.month;
    const nextYear = typeof data.year === 'number' ? data.year : current.year;
    const nextAmount = typeof data.amount === 'number' ? data.amount : current.amount;
    const limits = await getMonthlyLimitPair(nextYear, nextMonth);
    const prCap = limits?.prLimit ?? 0;
    if (prCap > 0) {
      const spent = await getPrMonthlySpent(nextYear, nextMonth, id);
      const nextTotal = spent + nextAmount;
      if (nextTotal > prCap) {
        return res.status(409).json({
          message: `PR monthly limit exceeded for ${nextYear}-${String(nextMonth).padStart(2, '0')}. Limit: ${prCap.toLocaleString('en-PH')}, projected PR total: ${nextTotal.toLocaleString('en-PH')}`,
        });
      }
    }

    const item = await prisma.pREntry.update({ where: { id }, data });
    res.json({ item });
  } catch {
    res.status(404).json({ message: 'Not found' });
  }
});

protectedApi.delete('/pr/:id', async (req, res) => {
  const id = req.params.id;
  try {
    await prisma.pREntry.delete({ where: { id } });
    res.status(204).send();
  } catch {
    res.status(404).json({ message: 'Not found' });
  }
});

// --- PO entries ---
/** PO stores Purchase Request No. as a 3-digit sequence only (e.g. "006"). Accepts legacy full YYYY-MM-NNN and keeps the seq part. */
function normalizePoPurchaseRequestSeq(raw: string | null | undefined): { ok: true; normalized: string | null } | { ok: false } {
  if (raw == null) return { ok: true, normalized: null };
  const s = String(raw).trim();
  if (s === '') return { ok: true, normalized: null };
  const full = parseDocNo(s.replace(/\s+/g, ''));
  if (full) return { ok: true, normalized: String(full.seq).padStart(3, '0') };
  const digits = s.replace(/\D/g, '');
  if (!digits) return { ok: false };
  if (digits.length > 3) return { ok: false };
  return { ok: true, normalized: digits.padStart(3, '0').slice(-3) };
}

const poCreateSchema = z.object({
  description: z.string().trim().min(1),
  activity: z.string().trim().min(1),
  amount: z.number().positive(),
  endUser: z.string().trim().min(1),
  purchaseRequestNo: z.union([z.string(), z.null()]).optional(),
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(1900).max(3000),
  createdAt: z.string().datetime().optional(),
});

protectedApi.get('/po', async (_req, res) => {
  const items = await prisma.pOEntry.findMany({ orderBy: { createdAt: 'asc' } });

  await Promise.all(items.map(async (row) => {
    const pr = row.purchaseRequestNo?.trim();
    if (pr) {
      const parsedFull = parseDocNo(pr.replace(/\s+/g, ''));
      if (parsedFull) {
        const seq = String(parsedFull.seq).padStart(3, '0');
        if (pr !== seq) {
          try {
            await prisma.pOEntry.update({
              where: { id: row.id },
              data: {
                purchaseRequestNo: seq,
                legacyPoNo: `PO-${row.year}-${seq}`,
              },
            });
            row.purchaseRequestNo = seq;
            row.legacyPoNo = `PO-${row.year}-${seq}`;
          } catch {
            // ignore
          }
        }
        return;
      }
    }

    if (row.purchaseRequestNo) return;
    const legacy = row.legacyPoNo ?? '';
    const digits = legacy.match(/\d+$/)?.[0];
    if (!digits) return;
    try {
      await prisma.pOEntry.update({
        where: { id: row.id },
        data: { purchaseRequestNo: digits },
      });
      row.purchaseRequestNo = digits;
    } catch {
      // ignore
    }
  }));

  res.json({ items });
});

protectedApi.post('/po', async (req, res) => {
  const parsed = poCreateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Invalid input' });

  const prNorm = normalizePoPurchaseRequestSeq(parsed.data.purchaseRequestNo);
  if (!prNorm.ok) {
    return res.status(400).json({ message: 'Purchase Request No. must be 1–3 digits (e.g. 006)' });
  }

  if (prNorm.normalized) {
    const dupPRNo = await prisma.pOEntry.findFirst({
      where: { purchaseRequestNo: prNorm.normalized },
      select: { id: true },
    });
    if (dupPRNo) return res.status(409).json({ message: 'Purchase Request No. already exists in PO table' });
  }

  const limits = await getMonthlyLimitPair(parsed.data.year, parsed.data.month);
  const poCap = limits?.poLimit ?? 0;
  if (poCap > 0) {
    const spent = await getPoMonthlySpent(parsed.data.year, parsed.data.month);
    const nextTotal = spent + parsed.data.amount;
    if (nextTotal > poCap) {
      return res.status(409).json({
        message: `PO monthly limit exceeded for ${parsed.data.year}-${String(parsed.data.month).padStart(2, '0')}. Limit: ${poCap.toLocaleString('en-PH')}, projected PO total: ${nextTotal.toLocaleString('en-PH')}`,
      });
    }
  }

  const { purchaseRequestNo: _rawPr, createdAt: createdAtStr, ...poRest } = parsed.data;
  const item = await prisma.pOEntry.create({
    data: {
      ...poRest,
      purchaseRequestNo: prNorm.normalized,
      ...(createdAtStr ? { createdAt: new Date(createdAtStr) } : {}),
      legacyPoNo: prNorm.normalized ? `PO-${parsed.data.year}-${prNorm.normalized}` : null,
    },
  });
  res.status(201).json({ item });
});

protectedApi.patch('/po/:id', async (req, res) => {
  const id = req.params.id;
  const parsed = poCreateSchema.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Invalid input' });

  try {
    const current = await prisma.pOEntry.findUnique({
      where: { id },
      select: { id: true, amount: true, month: true, year: true },
    });
    if (!current) return res.status(404).json({ message: 'Not found' });

    const data: any = { ...parsed.data };
    if (typeof data.createdAt === 'string') {
      data.createdAt = new Date(data.createdAt);
    }
    if (typeof data.purchaseRequestNo === 'string' || data.purchaseRequestNo === null) {
      const prNorm = normalizePoPurchaseRequestSeq(data.purchaseRequestNo === null ? null : data.purchaseRequestNo);
      if (!prNorm.ok) {
        return res.status(400).json({ message: 'Purchase Request No. must be 1–3 digits (e.g. 006)' });
      }
      data.purchaseRequestNo = prNorm.normalized;
      if (prNorm.normalized) {
        const exists = await prisma.pOEntry.findFirst({
          where: { purchaseRequestNo: prNorm.normalized, NOT: { id } },
          select: { id: true },
        });
        if (exists) return res.status(409).json({ message: 'Purchase Request No. already exists in PO table' });
      }
      const y = typeof data.year === 'number' ? data.year : current.year;
      if (prNorm.normalized) {
        data.legacyPoNo = `PO-${y}-${prNorm.normalized}`;
      } else if (data.purchaseRequestNo === null) {
        data.legacyPoNo = null;
      }
    }
    const nextMonth = typeof data.month === 'number' ? data.month : current.month;
    const nextYear = typeof data.year === 'number' ? data.year : current.year;
    const nextAmount = typeof data.amount === 'number' ? data.amount : current.amount;
    const limits = await getMonthlyLimitPair(nextYear, nextMonth);
    const poCap = limits?.poLimit ?? 0;
    if (poCap > 0) {
      const spent = await getPoMonthlySpent(nextYear, nextMonth, id);
      const nextTotal = spent + nextAmount;
      if (nextTotal > poCap) {
        return res.status(409).json({
          message: `PO monthly limit exceeded for ${nextYear}-${String(nextMonth).padStart(2, '0')}. Limit: ${poCap.toLocaleString('en-PH')}, projected PO total: ${nextTotal.toLocaleString('en-PH')}`,
        });
      }
    }
    const item = await prisma.pOEntry.update({ where: { id }, data });
    res.json({ item });
  } catch {
    res.status(404).json({ message: 'Not found' });
  }
});

protectedApi.delete('/po/:id', async (req, res) => {
  const id = req.params.id;
  try {
    await prisma.pOEntry.delete({ where: { id } });
    res.status(204).send();
  } catch {
    res.status(404).json({ message: 'Not found' });
  }
});

// --- Office budgets ---
protectedApi.get('/budgets', async (_req, res) => {
  const rows = await prisma.officeBudget.findMany();
  const budgets = Object.fromEntries(rows.map(r => [r.office, r.budget]));
  res.json({ budgets });
});

const budgetSetSchema = z.object({
  office: z.string().trim().min(1),
  budget: z.number().finite(),
});

protectedApi.put('/budgets', async (req, res) => {
  const parsed = budgetSetSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Invalid input' });

  const { office, budget } = parsed.data;
  await prisma.officeBudget.upsert({
    where: { office },
    create: { office, budget },
    update: { budget },
  });

  res.status(204).send();
});

// --- Monthly purchase limits ---
protectedApi.get('/monthly-limits', async (_req, res) => {
  const rows = await prisma.monthlyPurchaseLimit.findMany({ orderBy: [{ year: 'asc' }, { month: 'asc' }] });
  const limits = Object.fromEntries(
    rows.map((r) => [`${r.year}-${String(r.month).padStart(2, '0')}`, { pr: r.prLimit, po: r.poLimit }]),
  );
  res.json({ limits });
});

const monthlyLimitSetSchema = z.object({
  year: z.number().int().min(1900).max(3000),
  month: z.number().int().min(1).max(12),
  prLimit: z.number().finite().nonnegative(),
  poLimit: z.number().finite().nonnegative(),
});

protectedApi.put('/monthly-limits', async (req, res) => {
  const parsed = monthlyLimitSetSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Invalid input' });

  const { year, month, prLimit, poLimit } = parsed.data;
  await prisma.monthlyPurchaseLimit.upsert({
    where: { year_month: { year, month } },
    create: { year, month, prLimit, poLimit },
    update: { prLimit, poLimit },
  });
  res.status(204).send();
});

app.use('/api', protectedApi);

const port = Number(process.env.PORT || 5175);

if (process.env.NODE_ENV === 'production') {
  const distPath = path.join(__dirname, '..', 'dist');
  const indexHtml = path.join(distPath, 'index.html');
  if (fs.existsSync(indexHtml)) {
    app.get('/', (_req, res) => {
      res.sendFile(indexHtml);
    });
    app.use(express.static(distPath));
    app.use((req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') return next();
      if (req.path.startsWith('/api')) return next();
      res.sendFile(indexHtml, (err) => {
        if (err) next(err);
      });
    });
    // eslint-disable-next-line no-console
    console.log(`Web UI: ${distPath}`);
  } else {
    // eslint-disable-next-line no-console
    console.warn('Production: dist/index.html missing. Run: npm run build');
  }
}

async function ensurePrismaSchema(): Promise<void> {
  if (process.env.NODE_ENV === 'production' && process.env.PRISMA_DB_PUSH_ON_START !== 'true') {
    return;
  }
  await execAsync('npx prisma db push --schema server/prisma/schema.prisma --skip-generate');
}

async function startServer() {
  try {
    await initializeDatabase();
    await ensurePrismaSchema();
    app.listen(port, '127.0.0.1', () => {
      // eslint-disable-next-line no-console
      console.log(`API listening on http://127.0.0.1:${port}`);
    });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Failed to start API server:', error);
    process.exit(1);
  }
}

void startServer();

