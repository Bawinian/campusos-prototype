import { Hono } from 'hono';
import type { AppVariables, Bindings } from '../types';
import { store } from '../lib/store';
import { requireAuth } from '../middleware/auth';

export const academicRoutes = new Hono<{ Bindings: Bindings; Variables: AppVariables }>();

/** Weekly Class Notes: Hides summaryPages & mnemonics until unlocked! */
academicRoutes.get('/notes', requireAuth, (c) => {
  const user = c.get('user');
  const notes = Array.from(store.notes.values()).map((n) => {
    const unlocked =
      store.noteUnlocks.has(`${user.id}:${n.id}:week`) ||
      store.noteUnlocks.has(`${user.id}:${n.id}:semester`);
    return {
      id: n.id,
      courseCode: n.courseCode,
      weekLabel: n.weekLabel,
      title: n.title,
      scholarLabel: n.scholarLabel,
      repLabel: n.repLabel,
      weekPriceKobo: n.weekPriceKobo,
      semesterPriceKobo: n.semesterPriceKobo,
      unlocked,
    };
  });
  return c.json({ ok: true, notes });
});

academicRoutes.get('/notes/:noteId/reader', requireAuth, (c) => {
  const user = c.get('user');
  const note = store.notes.get(c.req.param('noteId'));
  if (!note) return c.json({ error: 'Note not found.' }, 404);

  const unlocked =
    store.noteUnlocks.has(`${user.id}:${note.id}:week`) ||
    store.noteUnlocks.has(`${user.id}:${note.id}:semester`);
  if (!unlocked) return c.json({ error: 'Unlock this note (₦100/wk or ₦600 semester) to read.' }, 403);

  return c.json({
    ok: true,
    note,
    watermark: `${user.matricNo} • ${user.whatsappPhone}`,
  });
});

/** Peer Tutoring: Student Request a Tutor (₦0 to post) */
academicRoutes.post('/tutors/requests', requireAuth, async (c) => {
  const user = c.get('user');
  const body = await c.req.json().catch(() => ({}));
  const courseCode = String(body.courseCode || '').trim().toUpperCase();
  const topic = String(body.topic || '').trim();
  const budgetKobo = Number(body.budgetKobo || 0);
  if (!courseCode || !topic || budgetKobo <= 0) {
    return c.json({ error: 'courseCode, topic, and positive budgetKobo are required.' }, 400);
  }
  const req = {
    id: 'tr-' + crypto.randomUUID().slice(0, 8),
    studentUserId: user.id,
    courseCode,
    topic,
    budgetKobo,
    format: String(body.format || '1-on-1 Private'),
    status: 'open',
  };
  store.tutorRequests.set(req.id, req);
  return c.json({ ok: true, request: req }, 201);
});

/** FYP Formatter: Enforces ₦2,450 (< ₦2,500 Paystack Cliff) & 1 Free Reformat limit */
academicRoutes.post('/fyp/jobs/:jobId/reformat', requireAuth, (c) => {
  const user = c.get('user');
  const job = store.fypJobs.get(c.req.param('jobId'));
  if (!job || job.userId !== user.id) return c.json({ error: 'FYP job not found.' }, 404);
  if (job.status !== 'ready') return c.json({ error: 'FYP job must be paid and formatted first.' }, 409);
  if (job.reformatCount >= 1) return c.json({ error: '1 free re-format already used on this reference.' }, 403);
  job.reformatCount += 1;
  return c.json({ ok: true, job });
});
