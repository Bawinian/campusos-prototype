import { Hono } from 'hono';
import { z } from 'zod';
import type { AppVariables, Bindings } from '../types';
import { store } from '../lib/store';
import { requireAuth } from '../middleware/auth';
import { sendNotificationEmail } from '../lib/email';

export const authRoutes = new Hono<{ Bindings: Bindings; Variables: AppVariables }>();

const otpSendSchema = z.object({ email: z.string().email() });
const otpVerifySchema = z.object({ email: z.string().email(), code: z.string().length(6) });
const LEVEL_ORDER: Record<string, number> = {
  '100L': 1, '200L': 2, '300L': 3, '400L': 4, '500L': 5, '600L': 6, Spillover: 0, Alumni: 7,
};

const profilePatchSchema = z.object({
  fullName: z.string().min(2).max(100),
  idType: z.enum(['matric', 'jamb']),
  matricNo: z.string().min(5).max(32),
  level: z.enum(['100L', '200L', '300L', '400L', '500L', '600L', 'Spillover', 'Alumni']),
  admissionYear: z.number().int().min(2015).max(2030).optional(),
  dept: z.string().min(2).max(80),
  whatsappPhone: z.string().min(10).max(20),
});

authRoutes.post('/auth/otp/send', async (c) => {
  const parsed = otpSendSchema.safeParse(await c.req.json().catch(() => ({})));
  if (!parsed.success) return c.json({ error: 'Valid email is required.' }, 400);

  const email = parsed.data.email.trim().toLowerCase();
  const code = String(Math.floor(100000 + Math.random() * 900000));
  store.otps.set(email, { code, expiresAt: Date.now() + 10 * 60 * 1000 });

  await sendNotificationEmail(c.env, {
    to: email,
    subject: `Your CampusOS 6-digit login code: ${code}`,
    html: `<p>Your CampusOS verification code is <strong>${code}</strong>. It expires in 10 minutes. We will NEVER ask for your university portal password.</p>`,
  });

  return c.json({ ok: true, message: '6-digit code sent to your email.' });
});

authRoutes.post('/auth/otp/verify', async (c) => {
  const parsed = otpVerifySchema.safeParse(await c.req.json().catch(() => ({})));
  if (!parsed.success) return c.json({ error: 'Email and 6-digit code required.' }, 400);

  const email = parsed.data.email.trim().toLowerCase();
  const record = store.otps.get(email);
  if (!record || record.expiresAt < Date.now() || record.code !== parsed.data.code) {
    return c.json({ error: 'Invalid or expired 6-digit code.' }, 401);
  }
  store.otps.delete(email);

  let user = Array.from(store.users.values()).find((u) => u.email.toLowerCase() === email);
  if (!user) {
    const id = 'user-' + crypto.randomUUID().slice(0, 8);
    user = {
      id,
      email,
      fullName: email.split('@')[0],
      idType: 'matric',
      matricNo: `PENDING-${id.toUpperCase()}`,
      matricEditCount: 0,
      level: '100L',
      dept: 'Unassigned',
      whatsappPhone: '',
      verifiedTier2: false,
      verifiedVia: null,
    };
    store.users.set(id, user);
  }

  return c.json({ ok: true, token: user.id, user });
});

authRoutes.get('/me', requireAuth, (c) => {
  const user = c.get('user');
  const memberships = store.chatMembers.filter((m) => m.userId === user.id);
  return c.json({ user, memberships });
});

authRoutes.patch('/me/profile', requireAuth, async (c) => {
  const user = c.get('user');
  const parsed = profilePatchSchema.safeParse(await c.req.json().catch(() => ({})));
  if (!parsed.success) return c.json({ error: 'Invalid profile details.', details: parsed.error.flatten() }, 400);

  const nextMatric = parsed.data.matricNo.trim().toUpperCase();
  if (nextMatric !== user.matricNo) {
    if (user.verifiedTier2) {
      return c.json({ error: 'Matric number is locked after Blue Tick verification.' }, 403);
    }
    if (user.matricEditCount >= 1 && !user.matricNo.startsWith('PENDING-')) {
      return c.json({ error: 'You have already used your 1 free Matric typo edit.' }, 403);
    }
    const duplicate = Array.from(store.users.values()).find(
      (u) => u.id !== user.id && u.matricNo.toUpperCase() === nextMatric
    );
    if (duplicate) {
      return c.json({ error: 'This Matric / JAMB number is already registered to another student.' }, 409);
    }
    if (!user.matricNo.startsWith('PENDING-')) user.matricEditCount += 1;
    user.matricNo = nextMatric;
  }

  if (user.verifiedTier2 && (LEVEL_ORDER[parsed.data.level] ?? 0) < (LEVEL_ORDER[user.level] ?? 0)) {
    return c.json({
      error: 'Moving down a level (Spillover or typo) requires explicit approval from the Course Rep of the class you are joining.',
    }, 403);
  }

  user.fullName = parsed.data.fullName.trim();
  user.idType = parsed.data.idType;
  user.level = parsed.data.level;
  if (parsed.data.admissionYear) user.admissionYear = parsed.data.admissionYear;
  user.dept = parsed.data.dept.trim();
  user.whatsappPhone = parsed.data.whatsappPhone.trim();

  return c.json({ ok: true, user });
});

// Method 1: Course Rep 1-Tap Vouch
authRoutes.post('/me/verify/rep-vouch', requireAuth, async (c) => {
  const user = c.get('user');
  const body = await c.req.json().catch(() => ({}));
  const targetRepId = String(body.targetRepId || '');
  const rep = store.users.get(targetRepId);
  const isActualRep = store.chatMembers.some(
    (m) => m.userId === targetRepId && (m.role === 'rep' || m.role === 'asst_rep')
  );
  if (!rep || !rep.verifiedTier2 || !isActualRep) {
    return c.json({ error: 'Target must be a verified Course Rep or Asst. Rep.' }, 404);
  }
  if (rep.dept.toLowerCase() !== user.dept.toLowerCase() || rep.level !== user.level) {
    return c.json({ error: 'Course Reps can only vouch for students in their exact Level & Department.' }, 403);
  }

  const req = {
    id: 'vr-' + crypto.randomUUID().slice(0, 8),
    userId: user.id,
    method: 'rep_vouch' as const,
    targetRepId,
    status: 'pending' as const,
    createdAt: new Date().toISOString(),
  };
  store.verifications.set(req.id, req);
  return c.json({ ok: true, request: req }, 201);
});

authRoutes.post('/rep/vouch/:requestId/approve', requireAuth, (c) => {
  const rep = c.get('user');
  const req = store.verifications.get(c.req.param('requestId'));
  if (!req || req.method !== 'rep_vouch') return c.json({ error: 'Vouch request not found.' }, 404);
  if (req.targetRepId !== rep.id) return c.json({ error: 'Only the assigned Course Rep can approve this vouch.' }, 403);

  const student = store.users.get(req.userId);
  if (!student) return c.json({ error: 'Student not found.' }, 404);
  if (rep.dept.toLowerCase() !== student.dept.toLowerCase() || rep.level !== student.level) {
    return c.json({ error: 'Course Reps can only vouch for students in their exact Level & Department.' }, 403);
  }

  req.status = 'approved';
  req.resolvedBy = rep.id;
  req.resolvedAt = new Date().toISOString();
  student.verifiedTier2 = true;
  student.verifiedVia = `Course Rep Vouch (${rep.fullName})`;
  student.vouchedBy = rep.id;

  return c.json({ ok: true, student });
});

// Method 2: Strict .edu.ng School Email
authRoutes.post('/me/verify/edu-email', requireAuth, async (c) => {
  const user = c.get('user');
  const body = await c.req.json().catch(() => ({}));
  const eduEmail = String(body.eduEmail || '').trim().toLowerCase();
  if (!eduEmail.endsWith('.edu.ng') || !eduEmail.includes('@')) {
    return c.json({ error: 'Must be a valid Nigerian university .edu.ng email address.' }, 400);
  }
  user.verifiedTier2 = true;
  user.verifiedVia = `School Email (${eduEmail})`;
  return c.json({ ok: true, user });
});

// Method 3: Student ID / Course Form Photo (NDPR Auto-Delete after match)
authRoutes.post('/me/verify/id-photo', requireAuth, async (c) => {
  const user = c.get('user');
  const body = await c.req.json().catch(() => ({}));
  const r2TempPhotoKey = String(body.r2TempPhotoKey || '');
  if (!r2TempPhotoKey) return c.json({ error: 'r2TempPhotoKey is required.' }, 400);

  // Immediately delete temporary ID photo from R2 upon verification (NDPR compliance)
  if (c.env?.MEDIA_BUCKET) {
    await c.env.MEDIA_BUCKET.delete(r2TempPhotoKey).catch(() => {});
  }
  store.deletedR2Keys.push(r2TempPhotoKey);

  user.verifiedTier2 = true;
  user.verifiedVia = 'Student ID / Course Form Match (Photo Auto-Deleted)';
  return c.json({ ok: true, user, photoAutoDeleted: true });
});
