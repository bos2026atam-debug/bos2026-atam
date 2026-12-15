import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { computeAllAccountValues, extractSummaryMetrics, mergeLeafMaps } from './src/shared/accounts.ts';
import {
  FISCAL_YEARS,
  LRA_DOC_TYPES,
  RKA_DOC_TYPES,
  RKA_REKAP_DOC_TYPES,
  type AuthUser,
  type DocType,
  type FiscalYear,
  type Jenjang,
  type StatusSekolah,
  type UserRole,
} from './src/shared/types.ts';
import {
  buildDinasDashboardSummary,
  buildRekap,
  createEmptyBudgetsMap,
  getOrCreateSchoolBudgets,
  getOrCreateSessionSecret,
  getYearBudgetsMap,
  hashPassword,
  loadDb,
  parseFiscalYear,
  sanitizeBudgetPayload,
  sanitizeSignatureFields,
  saveDb,
  toPublicSchool,
  verifyPassword,
} from './server/db.ts';

interface TokenPayload {
  sub: string;
  role: UserRole;
  fiscalYear: FiscalYear;
  schoolId?: string;
  exp: number;
}

const SESSION_SECRET = getOrCreateSessionSecret();
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

const ALL_DOC_TYPES = new Set<DocType>([...RKA_DOC_TYPES, ...LRA_DOC_TYPES]);

function signToken(payload: Omit<TokenPayload, 'exp'>): string {
  const fullPayload: TokenPayload = {
    ...payload,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TokenPayload;
    if (!parsed || typeof parsed.exp !== 'number' || Date.now() > parsed.exp) return null;
    if (parsed.role !== 'dinas' && parsed.role !== 'sekolah') return null;
    parsed.fiscalYear = parseFiscalYear(parsed.fiscalYear);
    return parsed;
  } catch {
    return null;
  }
}

interface AuthedRequest extends Request {
  auth?: TokenPayload;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Sesi login tidak ditemukan. Silakan masuk kembali.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Sesi login telah berakhir atau tidak valid.' });
    return;
  }
  req.auth = payload;
  next();
}

function requireRole(role: UserRole) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    if (!req.auth || req.auth.role !== role) {
      res.status(403).json({ error: 'Akses ditolak untuk peran pengguna ini.' });
      return;
    }
    next();
  };
}

// Simple in-memory rate limit for login endpoint
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function checkLoginRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  entry.count += 1;
  return entry.count <= 30;
}

function buildAuthUser(payload: TokenPayload): AuthUser | null {
  const db = loadDb();
  const fiscalYear = parseFiscalYear(payload.fiscalYear);
  if (payload.role === 'dinas') {
    return {
      id: db.admin.id,
      username: db.admin.username,
      role: 'dinas',
      displayName: db.admin.displayName,
      fiscalYear,
    };
  }
  const school = db.schools.find((s) => s.id === payload.schoolId);
  if (!school || !school.active) return null;
  return {
    id: school.id,
    username: school.username,
    role: 'sekolah',
    displayName: school.name,
    fiscalYear,
    schoolId: school.id,
    school: toPublicSchool(school),
  };
}

async function startServer() {
  // Initialize store on boot
  loadDb();

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '4mb' }));

  // ==================== AUTH ROUTES ====================
  app.post('/api/auth/login', (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (!checkLoginRateLimit(clientIp)) {
      res.status(429).json({ error: 'Terlalu banyak percobaan login. Silakan coba 1 menit lagi.' });
      return;
    }

    const rawUsername = typeof req.body?.username === 'string' ? req.body.username.trim().toLowerCase() : '';
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';
    const portalHint = req.body?.portal === 'dinas' || req.body?.portal === 'sekolah' ? req.body.portal : undefined;

    if (
      req.body?.fiscalYear !== undefined &&
      !FISCAL_YEARS.includes(Number(req.body.fiscalYear) as FiscalYear)
    ) {
      res.status(400).json({ error: 'Tahun anggaran tidak valid.' });
      return;
    }
    const fiscalYear = parseFiscalYear(req.body?.fiscalYear);

    if (!rawUsername || !rawPassword) {
      res.status(400).json({ error: 'Username dan password wajib diisi.' });
      return;
    }

    const db = loadDb();

    // Check Dinas Server admin
    if ((!portalHint || portalHint === 'dinas') && rawUsername === db.admin.username) {
      if (!verifyPassword(rawPassword, db.admin.passwordHash)) {
        res.status(401).json({ error: 'Username atau password Dinas tidak sesuai.' });
        return;
      }
      const token = signToken({ sub: db.admin.id, role: 'dinas', fiscalYear });
      res.json({
        token,
        user: {
          id: db.admin.id,
          username: db.admin.username,
          role: 'dinas',
          displayName: db.admin.displayName,
          fiscalYear,
        } satisfies AuthUser,
      });
      return;
    }

    // Check Sekolah Client user
    if (!portalHint || portalHint === 'sekolah') {
      const school = db.schools.find((s) => s.username.toLowerCase() === rawUsername);
      if (!school) {
        res.status(401).json({
          error:
            portalHint === 'sekolah'
              ? 'Username sekolah tidak ditemukan.'
              : 'Username atau password tidak sesuai.',
        });
        return;
      }
      if (!school.active || !school.passwordHash) {
        res.status(403).json({
          error: 'Akun sekolah ini belum diaktifkan oleh Admin Dinas. Silakan hubungi Disdikbud.',
        });
        return;
      }
      if (!verifyPassword(rawPassword, school.passwordHash)) {
        res.status(401).json({
          error:
            portalHint === 'sekolah'
              ? 'Username atau password sekolah tidak sesuai.'
              : 'Username atau password tidak sesuai.',
        });
        return;
      }
      const token = signToken({ sub: school.id, role: 'sekolah', fiscalYear, schoolId: school.id });
      res.json({
        token,
        user: {
          id: school.id,
          username: school.username,
          role: 'sekolah',
          displayName: school.name,
          fiscalYear,
          schoolId: school.id,
          school: toPublicSchool(school),
        } satisfies AuthUser,
      });
      return;
    }

    res.status(401).json({ error: 'Username atau password tidak sesuai.' });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.auth ? buildAuthUser(req.auth) : null;
    if (!user) {
      res.status(401).json({ error: 'Akun tidak aktif atau tidak ditemukan.' });
      return;
    }
    res.json({ user });
  });

  app.post('/api/auth/change-password', requireAuth, (req: AuthedRequest, res: Response) => {
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (newPassword.length < 6 || newPassword.length > 128) {
      res.status(400).json({ error: 'Password baru minimal 6 karakter.' });
      return;
    }

    const db = loadDb();
    if (req.auth?.role === 'dinas') {
      if (!verifyPassword(currentPassword, db.admin.passwordHash)) {
        res.status(401).json({ error: 'Password lama tidak sesuai.' });
        return;
      }
      db.admin.passwordHash = hashPassword(newPassword);
      db.admin.updatedAt = new Date().toISOString();
      saveDb(db);
      res.json({ ok: true });
      return;
    }

    if (req.auth?.role === 'sekolah' && req.auth.schoolId) {
      const school = db.schools.find((s) => s.id === req.auth?.schoolId);
      if (!school || !verifyPassword(currentPassword, school.passwordHash)) {
        res.status(401).json({ error: 'Password lama tidak sesuai.' });
        return;
      }
      school.passwordHash = hashPassword(newPassword);
      school.updatedAt = new Date().toISOString();
      saveDb(db);
      res.json({ ok: true });
      return;
    }

    res.status(403).json({ error: 'Akses ditolak.' });
  });

  // ==================== DINAS SERVER ROUTES ====================
  app.get('/api/dinas/dashboard', requireAuth, requireRole('dinas'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const fiscalYear = parseFiscalYear(req.auth?.fiscalYear);
    res.json(buildDinasDashboardSummary(db, fiscalYear));
  });

  app.get('/api/dinas/rekap', requireAuth, requireRole('dinas'), (req: AuthedRequest, res: Response) => {
    const moduleParam = req.query.module === 'lra' ? 'lra' : 'rka';
    const subTypeParam = typeof req.query.subType === 'string' ? req.query.subType : 'total';
    const jenjangParam: Jenjang = req.query.jenjang === 'SMP' ? 'SMP' : 'SD';
    const statusParam: StatusSekolah = req.query.status === 'SWASTA' ? 'SWASTA' : 'NEGERI';
    const fiscalYear = parseFiscalYear(req.auth?.fiscalYear);

    let validSubType: 'total' | DocType = 'total';
    if (subTypeParam !== 'total') {
      if (
        (moduleParam === 'rka' && RKA_DOC_TYPES.includes(subTypeParam as DocType)) ||
        (moduleParam === 'lra' && LRA_DOC_TYPES.includes(subTypeParam as DocType))
      ) {
        validSubType = subTypeParam as DocType;
      } else {
        res.status(400).json({ error: 'Sub menu rekap tidak valid.' });
        return;
      }
    }

    const db = loadDb();
    res.json(buildRekap(db, moduleParam, validSubType, jenjangParam, statusParam, fiscalYear));
  });

  app.get('/api/dinas/schools', requireAuth, requireRole('dinas'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const yearMap = getYearBudgetsMap(db, parseFiscalYear(req.auth?.fiscalYear));
    const list = db.schools.map((s) => {
      const budgets = yearMap[s.id] ?? createEmptyBudgetsMap();
      const syncedDocs = (Object.keys(budgets) as DocType[]).filter((k) => Boolean(budgets[k]?.syncedAt));
      return {
        ...toPublicSchool(s),
        hasPassword: Boolean(s.passwordHash),
        syncedDocs,
      };
    });
    res.json({ schools: list });
  });

  app.post('/api/dinas/schools', requireAuth, requireRole('dinas'), (req: AuthedRequest, res: Response) => {
    const body = req.body ?? {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const jenjang: Jenjang = body.jenjang === 'SMP' ? 'SMP' : 'SD';
    const status: StatusSekolah = body.status === 'SWASTA' ? 'SWASTA' : 'NEGERI';
    const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const active = Boolean(body.active);
    const kodeUrut = Number.isFinite(Number(body.kodeUrut)) ? Number(body.kodeUrut) : 1;

    if (!name || name.length < 3) {
      res.status(400).json({ error: 'Nama sekolah minimal 3 karakter.' });
      return;
    }
    if (!username || !/^[a-z0-9_.-]{3,50}$/.test(username)) {
      res.status(400).json({ error: 'Username harus 3–50 karakter (huruf kecil, angka, _, ., -).' });
      return;
    }
    if (active && password.length < 4) {
      res.status(400).json({ error: 'Password minimal 4 karakter untuk mengaktifkan login sekolah.' });
      return;
    }

    const db = loadDb();
    if (
      username === db.admin.username ||
      db.schools.some((s) => s.username.toLowerCase() === username)
    ) {
      res.status(409).json({ error: 'Username sudah digunakan oleh akun lain.' });
      return;
    }

    const now = new Date().toISOString();
    const id = `school_${crypto.randomBytes(6).toString('hex')}`;
    const newSchool = {
      id,
      kodeUrut,
      name,
      jenjang,
      status,
      npsn: typeof body.npsn === 'string' ? body.npsn.trim().slice(0, 20) : '',
      kecamatan: typeof body.kecamatan === 'string' ? body.kecamatan.trim().slice(0, 60) : '',
      kepalaSekolah: typeof body.kepalaSekolah === 'string' ? body.kepalaSekolah.trim().slice(0, 100) : '',
      komiteSekolah: typeof body.komiteSekolah === 'string' ? body.komiteSekolah.trim().slice(0, 100) : '',
      pengawas: typeof body.pengawas === 'string' ? body.pengawas.trim().slice(0, 100) : '',
      username,
      active: active && password.length >= 4,
      passwordHash: password.length >= 4 ? hashPassword(password) : null,
      createdAt: now,
      updatedAt: now,
    };

    db.schools.push(newSchool);
    db.budgets[id] = createEmptyBudgetsMap();
    getOrCreateSchoolBudgets(db, parseFiscalYear(req.auth?.fiscalYear), id);
    saveDb(db);

    res.status(201).json({
      school: {
        ...toPublicSchool(newSchool),
        hasPassword: Boolean(newSchool.passwordHash),
        syncedDocs: [],
      },
    });
  });

  app.put('/api/dinas/schools/:id', requireAuth, requireRole('dinas'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const school = db.schools.find((s) => s.id === req.params.id);
    if (!school) {
      res.status(404).json({ error: 'Sekolah tidak ditemukan.' });
      return;
    }

    const body = req.body ?? {};
    if (typeof body.name === 'string' && body.name.trim().length >= 3) {
      school.name = body.name.trim().slice(0, 150);
    }
    if (body.jenjang === 'SD' || body.jenjang === 'SMP') {
      school.jenjang = body.jenjang;
    }
    if (body.status === 'NEGERI' || body.status === 'SWASTA') {
      school.status = body.status;
    }
    if (body.kodeUrut !== undefined && Number.isFinite(Number(body.kodeUrut))) {
      school.kodeUrut = Number(body.kodeUrut);
    }
    if (typeof body.npsn === 'string') school.npsn = body.npsn.trim().slice(0, 20);
    if (typeof body.kecamatan === 'string') school.kecamatan = body.kecamatan.trim().slice(0, 60);
    if (typeof body.kepalaSekolah === 'string') school.kepalaSekolah = body.kepalaSekolah.trim().slice(0, 100);
    if (typeof body.komiteSekolah === 'string') school.komiteSekolah = body.komiteSekolah.trim().slice(0, 100);
    if (typeof body.pengawas === 'string') school.pengawas = body.pengawas.trim().slice(0, 100);

    if (typeof body.username === 'string') {
      const nextUsername = body.username.trim().toLowerCase();
      if (!/^[a-z0-9_.-]{3,50}$/.test(nextUsername)) {
        res.status(400).json({ error: 'Username harus 3–50 karakter (huruf kecil, angka, _, ., -).' });
        return;
      }
      if (
        nextUsername === db.admin.username ||
        db.schools.some((s) => s.id !== school.id && s.username.toLowerCase() === nextUsername)
      ) {
        res.status(409).json({ error: 'Username sudah dipakai sekolah lain.' });
        return;
      }
      school.username = nextUsername;
    }

    if (typeof body.password === 'string' && body.password.length > 0) {
      if (body.password.length < 4) {
        res.status(400).json({ error: 'Password minimal 4 karakter.' });
        return;
      }
      school.passwordHash = hashPassword(body.password);
    }

    if (typeof body.active === 'boolean') {
      if (body.active && !school.passwordHash) {
        res.status(400).json({ error: 'Tetapkan password terlebih dahulu sebelum mengaktifkan akun sekolah.' });
        return;
      }
      school.active = body.active;
    }

    school.updatedAt = new Date().toISOString();
    saveDb(db);

    const yearMap = getYearBudgetsMap(db, parseFiscalYear(req.auth?.fiscalYear));
    const budgets = yearMap[school.id] ?? createEmptyBudgetsMap();
    const syncedDocs = (Object.keys(budgets) as DocType[]).filter((k) => Boolean(budgets[k]?.syncedAt));

    res.json({
      school: {
        ...toPublicSchool(school),
        hasPassword: Boolean(school.passwordHash),
        syncedDocs,
      },
    });
  });

  app.delete('/api/dinas/schools/:id', requireAuth, requireRole('dinas'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const idx = db.schools.findIndex((s) => s.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Sekolah tidak ditemukan.' });
      return;
    }
    const [removed] = db.schools.splice(idx, 1);
    delete db.budgets[removed.id];
    if (db.budgetsByYear) {
      for (const yearMap of Object.values(db.budgetsByYear)) {
        delete yearMap[removed.id];
      }
    }
    saveDb(db);
    res.json({ ok: true });
  });

  app.post('/api/dinas/schools/activate-all', requireAuth, requireRole('dinas'), (req: AuthedRequest, res: Response) => {
    const mode = req.body?.mode === 'custom' ? 'custom' : 'random';
    const customPassword = typeof req.body?.customPassword === 'string' ? req.body.customPassword : '';
    const resetExisting = Boolean(req.body?.resetExisting);

    if (mode === 'custom' && (customPassword.length < 4 || customPassword.length > 128)) {
      res.status(400).json({ error: 'Password awal minimal 4 karakter.' });
      return;
    }

    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const makeRandomPassword = (): string => {
      const bytes = crypto.randomBytes(8);
      let out = '';
      for (let i = 0; i < 8; i++) {
        out += alphabet[bytes[i] % alphabet.length];
      }
      return out;
    };

    const db = loadDb();
    const now = new Date().toISOString();
    const generatedCredentials: Array<{ id: string; username: string; password: string }> = [];
    let activatedCount = 0;

    for (const school of db.schools) {
      const needsActivation = !school.active || !school.passwordHash;
      if (needsActivation || resetExisting) {
        const plainPassword = mode === 'custom' ? customPassword : makeRandomPassword();
        school.passwordHash = hashPassword(plainPassword);
        school.active = true;
        school.updatedAt = now;
        activatedCount++;
        generatedCredentials.push({
          id: school.id,
          username: school.username,
          password: plainPassword,
        });
      }
    }

    saveDb(db);

    const yearMap = getYearBudgetsMap(db, parseFiscalYear(req.auth?.fiscalYear));
    const list = db.schools.map((s) => {
      const budgets = yearMap[s.id] ?? createEmptyBudgetsMap();
      const syncedDocs = (Object.keys(budgets) as DocType[]).filter((k) => Boolean(budgets[k]?.syncedAt));
      return {
        ...toPublicSchool(s),
        hasPassword: Boolean(s.passwordHash),
        syncedDocs,
      };
    });

    res.json({
      ok: true,
      activatedCount,
      schools: list,
      generatedCredentials,
    });
  });

  // ==================== SEKOLAH CLIENT ROUTES ====================
  app.get('/api/client/dashboard', requireAuth, requireRole('sekolah'), (req: AuthedRequest, res: Response) => {
    const db = loadDb();
    const fiscalYear = parseFiscalYear(req.auth?.fiscalYear);
    const school = db.schools.find((s) => s.id === req.auth?.schoolId);
    if (!school) {
      res.status(404).json({ error: 'Profil sekolah tidak ditemukan.' });
      return;
    }

    const yearMap = getYearBudgetsMap(db, fiscalYear);
    const budgets = yearMap[school.id] ?? createEmptyBudgetsMap();

    const docSummaries = ([...RKA_DOC_TYPES, ...LRA_DOC_TYPES] as DocType[]).map((dt) => {
      const doc = budgets[dt];
      const draftComputed = computeAllAccountValues(doc.values);
      const syncedComputed = computeAllAccountValues(doc.syncedValues);
      return {
        docType: dt,
        draftUpdatedAt: doc.draftUpdatedAt,
        syncedAt: doc.syncedAt,
        draftSummary: extractSummaryMetrics(draftComputed),
        syncedSummary: extractSummaryMetrics(syncedComputed),
        hasPendingChanges:
          Boolean(doc.draftUpdatedAt) &&
          (!doc.syncedAt || JSON.stringify(doc.values) !== JSON.stringify(doc.syncedValues)),
      };
    });

    // Aggregate client totals across RKA (Murni + Kinerja) and LRA (Sem 1 + Sem 2 + Kinerja)
    const rkaDraftLeaf = mergeLeafMaps(RKA_REKAP_DOC_TYPES.map((dt) => budgets[dt].values));
    const lraDraftLeaf = mergeLeafMaps(LRA_DOC_TYPES.map((dt) => budgets[dt].values));
    const rkaSyncedLeaf = mergeLeafMaps(RKA_REKAP_DOC_TYPES.map((dt) => budgets[dt].syncedValues));
    const lraSyncedLeaf = mergeLeafMaps(LRA_DOC_TYPES.map((dt) => budgets[dt].syncedValues));

    res.json({
      school: toPublicSchool(school),
      rkaDraftSummary: extractSummaryMetrics(computeAllAccountValues(rkaDraftLeaf)),
      rkaSyncedSummary: extractSummaryMetrics(computeAllAccountValues(rkaSyncedLeaf)),
      lraDraftSummary: extractSummaryMetrics(computeAllAccountValues(lraDraftLeaf)),
      lraSyncedSummary: extractSummaryMetrics(computeAllAccountValues(lraSyncedLeaf)),
      docs: docSummaries,
    });
  });

  app.get('/api/client/budget/:docType', requireAuth, requireRole('sekolah'), (req: AuthedRequest, res: Response) => {
    const docType = req.params.docType as DocType;
    if (!ALL_DOC_TYPES.has(docType)) {
      res.status(400).json({ error: 'Jenis dokumen RKA/LRA tidak valid.' });
      return;
    }
    const db = loadDb();
    const fiscalYear = parseFiscalYear(req.auth?.fiscalYear);
    const school = db.schools.find((s) => s.id === req.auth?.schoolId);
    if (!school) {
      res.status(404).json({ error: 'Sekolah tidak ditemukan.' });
      return;
    }
    const yearMap = getYearBudgetsMap(db, fiscalYear);
    const budgets = yearMap[school.id] ?? createEmptyBudgetsMap();
    const doc = budgets[docType];

    res.json({
      school: toPublicSchool(school),
      docType,
      doc,
      computedDraft: computeAllAccountValues(doc.values),
      computedSynced: computeAllAccountValues(doc.syncedValues),
    });
  });

  app.put('/api/client/budget/:docType', requireAuth, requireRole('sekolah'), (req: AuthedRequest, res: Response) => {
    const docType = req.params.docType as DocType;
    if (!ALL_DOC_TYPES.has(docType)) {
      res.status(400).json({ error: 'Jenis dokumen RKA/LRA tidak valid.' });
      return;
    }
    const db = loadDb();
    const fiscalYear = parseFiscalYear(req.auth?.fiscalYear);
    const school = db.schools.find((s) => s.id === req.auth?.schoolId);
    if (!school) {
      res.status(404).json({ error: 'Sekolah tidak ditemukan.' });
      return;
    }
    const schoolBudgets = getOrCreateSchoolBudgets(db, fiscalYear, school.id);

    const cleanValues = sanitizeBudgetPayload(req.body?.values);
    const sigs = sanitizeSignatureFields(req.body ?? {});
    if (sigs.kepalaSekolah !== undefined) school.kepalaSekolah = sigs.kepalaSekolah;
    if (sigs.komiteSekolah !== undefined) school.komiteSekolah = sigs.komiteSekolah;
    if (sigs.pengawas !== undefined) school.pengawas = sigs.pengawas;
    school.updatedAt = new Date().toISOString();

    const doc = schoolBudgets[docType];
    doc.values = cleanValues;
    doc.draftUpdatedAt = new Date().toISOString();

    saveDb(db);

    res.json({
      school: toPublicSchool(school),
      docType,
      doc,
      computedDraft: computeAllAccountValues(doc.values),
    });
  });

  app.post('/api/client/sync/:docType', requireAuth, requireRole('sekolah'), (req: AuthedRequest, res: Response) => {
    const docType = req.params.docType as DocType;
    if (!ALL_DOC_TYPES.has(docType)) {
      res.status(400).json({ error: 'Jenis dokumen RKA/LRA tidak valid.' });
      return;
    }
    const db = loadDb();
    const fiscalYear = parseFiscalYear(req.auth?.fiscalYear);
    const school = db.schools.find((s) => s.id === req.auth?.schoolId);
    if (!school) {
      res.status(404).json({ error: 'Sekolah tidak ditemukan.' });
      return;
    }
    const schoolBudgets = getOrCreateSchoolBudgets(db, fiscalYear, school.id);

    const doc = schoolBudgets[docType];
    if (req.body?.values) {
      doc.values = sanitizeBudgetPayload(req.body.values);
      doc.draftUpdatedAt = new Date().toISOString();
    }
    const sigs = sanitizeSignatureFields(req.body ?? {});
    if (sigs.kepalaSekolah !== undefined) school.kepalaSekolah = sigs.kepalaSekolah;
    if (sigs.komiteSekolah !== undefined) school.komiteSekolah = sigs.komiteSekolah;
    if (sigs.pengawas !== undefined) school.pengawas = sigs.pengawas;
    school.updatedAt = new Date().toISOString();

    const now = new Date().toISOString();
    doc.syncedValues = { ...doc.values };
    doc.syncedAt = now;

    saveDb(db);

    res.json({
      ok: true,
      syncedAt: now,
      school: toPublicSchool(school),
      docType,
      doc,
      computedSynced: computeAllAccountValues(doc.syncedValues),
    });
  });

  // ==================== VITE / STATIC SERVING ====================
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SIPBOS server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
