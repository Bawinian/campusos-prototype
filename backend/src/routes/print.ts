import { Hono } from 'hono';
import { z } from 'zod';
import type { AppVariables, Bindings } from '../types';
import { store } from '../lib/store';
import { requireAuth } from '../middleware/auth';

export const printRoutes = new Hono<{ Bindings: Bindings; Variables: AppVariables }>();

const broadcastSchema = z.object({
  fileName: z.string().min(1),
  r2PdfKey: z.string().min(1),
  pages: z.number().int().min(1).max(500),
  copies: z.number().int().min(1).max(20).default(1),
  isColor: z.boolean().default(false),
  isDuplex: z.boolean().default(false),
  isSpiral: z.boolean().default(false),
  shopIds: z.array(z.string()).min(1),
});

printRoutes.get('/print/shops', (c) => {
  return c.json({ ok: true, shops: Array.from(store.printShops.values()) });
});

printRoutes.post('/print/jobs/broadcast', requireAuth, async (c) => {
  const user = c.get('user');
  const parsed = broadcastSchema.safeParse(await c.req.json().catch(() => ({})));
  if (!parsed.success) return c.json({ error: 'Invalid print broadcast.', details: parsed.error.flatten() }, 400);

  const d = parsed.data;
  const openShopIds = d.shopIds.filter((id) => store.printShops.get(id)?.isOpen);
  if (openShopIds.length === 0) {
    return c.json({ error: 'None of the selected print shops are currently OPEN.' }, 409);
  }

  const rateKobo = d.isColor ? 15000 : 5000;
  const spiralKobo = d.isSpiral ? 20000 : 0;
  const shopAmountKobo = d.pages * d.copies * rateKobo + spiralKobo;

  const job = {
    id: 'job-' + crypto.randomUUID().slice(0, 8),
    studentUserId: user.id,
    studentName: user.fullName,
    studentMatric: user.matricNo,
    studentPhone: user.whatsappPhone,
    fileName: d.fileName,
    r2PdfKey: d.r2PdfKey,
    pages: d.pages,
    copies: d.copies,
    isColor: d.isColor,
    isDuplex: d.isDuplex,
    isSpiral: d.isSpiral,
    shopAmountKobo,
    queueFeeKobo: 10000,
    lane: 'incoming' as const,
    targetShopIds: openShopIds,
    declinedShopIds: [],
    acceptedShopId: null,
    lockExpiresAt: null,
    pickupCode: null,
    printSent: false,
    handedOverAt: null,
    createdAt: new Date().toISOString(),
  };
  store.printJobs.set(job.id, job);
  return c.json({ ok: true, job }, 201);
});

/** Operator: Toggle SHOP OPEN / PAUSED (Gen Off) */
printRoutes.patch('/operator/print/shops/:shopId/status', requireAuth, async (c) => {
  const user = c.get('user');
  const shop = store.printShops.get(c.req.param('shopId'));
  if (!shop) return c.json({ error: 'Print shop not found.' }, 404);
  if (shop.operatorUserId !== user.id) return c.json({ error: 'Only this shop operator can change status.' }, 403);

  const body = await c.req.json().catch(() => ({}));
  shop.isOpen = Boolean(body.isOpen);
  shop.pausedReason = shop.isOpen ? null : String(body.pausedReason || 'Gen Off / Paused');
  return c.json({ ok: true, shop });
});

/** Operator: Atomic First-to-Accept Claim (Strictly 1 shop wins!) */
printRoutes.post('/operator/print/jobs/:jobId/accept', requireAuth, (c) => {
  const user = c.get('user');
  const job = store.printJobs.get(c.req.param('jobId'));
  if (!job) return c.json({ error: 'Print job not found.' }, 404);

  const shop = Array.from(store.printShops.values()).find((s) => s.operatorUserId === user.id);
  if (!shop || !job.targetShopIds.includes(shop.id)) {
    return c.json({ error: 'You are not a target shop for this print job.' }, 403);
  }
  if (!shop.isOpen) {
    return c.json({ error: 'Your shop is currently PAUSED. Switch to SHOP OPEN first.' }, 409);
  }
  if (job.lane !== 'incoming' || job.acceptedShopId !== null) {
    return c.json({ error: 'Already claimed by another print shop.' }, 409);
  }

  job.acceptedShopId = shop.id;
  job.lane = 'unpaid';
  job.lockExpiresAt = Date.now() + 5 * 60 * 1000;
  return c.json({ ok: true, job });
});

/** Operator: Mark Print Sent (Double-print guard) — strictly blocked if unpaid! */
printRoutes.post('/operator/print/jobs/:jobId/print-sent', requireAuth, (c) => {
  const user = c.get('user');
  const job = store.printJobs.get(c.req.param('jobId'));
  if (!job) return c.json({ error: 'Print job not found.' }, 404);
  const shop = job.acceptedShopId ? store.printShops.get(job.acceptedShopId) : null;
  if (!shop || shop.operatorUserId !== user.id) return c.json({ error: 'Forbidden.' }, 403);
  if (job.lane !== 'paid') {
    return c.json({ error: 'DO NOT PRINT YET! Student has not completed Paystack payment.' }, 409);
  }
  job.printSent = true;
  return c.json({ ok: true, job, signedPdfUrl: `https://r2.campusos.ng/signed/${job.r2PdfKey}` });
});

/** Operator: Mark Ready -> Hand Over -> Undo Hand Over */
printRoutes.post('/operator/print/jobs/:jobId/ready', requireAuth, (c) => {
  const user = c.get('user');
  const job = store.printJobs.get(c.req.param('jobId'));
  const shop = job?.acceptedShopId ? store.printShops.get(job.acceptedShopId) : null;
  if (!job || !shop || shop.operatorUserId !== user.id) return c.json({ error: 'Forbidden.' }, 403);
  if (job.lane !== 'paid') return c.json({ error: 'Job must be PAID before marking ready.' }, 409);
  job.lane = 'ready';
  return c.json({ ok: true, job });
});

printRoutes.post('/operator/print/jobs/:jobId/handover', requireAuth, (c) => {
  const user = c.get('user');
  const job = store.printJobs.get(c.req.param('jobId'));
  const shop = job?.acceptedShopId ? store.printShops.get(job.acceptedShopId) : null;
  if (!job || !shop || shop.operatorUserId !== user.id) return c.json({ error: 'Forbidden.' }, 403);
  if (job.lane !== 'ready') return c.json({ error: 'Job must be READY before handover.' }, 409);
  job.lane = 'done';
  job.handedOverAt = new Date().toISOString();
  return c.json({ ok: true, job });
});

printRoutes.post('/operator/print/jobs/:jobId/undo-handover', requireAuth, (c) => {
  const user = c.get('user');
  const job = store.printJobs.get(c.req.param('jobId'));
  const shop = job?.acceptedShopId ? store.printShops.get(job.acceptedShopId) : null;
  if (!job || !shop || shop.operatorUserId !== user.id) return c.json({ error: 'Forbidden.' }, 403);
  if (job.lane !== 'done') return c.json({ error: 'Job is not in Completed state.' }, 409);
  job.lane = 'ready';
  job.handedOverAt = null;
  return c.json({ ok: true, job });
});
