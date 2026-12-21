import { Hono } from 'hono';
import { z } from 'zod';
import type { AppVariables, Bindings, PaymentRecord } from '../types';
import { store } from '../lib/store';
import { verifyPaystackSignature } from '../lib/crypto';
import { sendNotificationEmail } from '../lib/email';

export const paymentRoutes = new Hono<{ Bindings: Bindings; Variables: AppVariables }>();

const initPaymentSchema = z.object({
  domain: z.enum([
    'campaign', 'note', 'print', 'pq', 'tutor_group', 'tutor_lock',
    'fyp', 'ticket', 'errand_tip', 'roommate_unlock',
  ]),
  entityId: z.string().min(1),
  payerUserId: z.string().optional(),
  payerName: z.string().min(2),
  payerMatric: z.string().min(4),
  payerPhone: z.string().min(10),
  metadata: z.record(z.unknown()).optional(),
});

paymentRoutes.post('/payments/initialize', async (c) => {
  const parsed = initPaymentSchema.safeParse(await c.req.json().catch(() => ({})));
  if (!parsed.success) return c.json({ error: 'Invalid payment payload.', details: parsed.error.flatten() }, 400);

  const data = parsed.data;
  const matric = data.payerMatric.trim().toUpperCase();

  // RED-TEAM LOOP 1 FIX: NEVER trust client-supplied prices! Compute authoritative amount on server.
  let amountKobo = 0;
  let feeKobo = 0;

  if (data.domain === 'campaign') {
    const camp = store.campaigns.get(data.entityId);
    if (!camp) return c.json({ error: 'Campaign not found.' }, 404);
    const alreadyPaid = store.campaignPayments.some(
      (cp) => cp.campaignId === data.entityId && cp.studentMatric.toUpperCase() === matric
    );
    if (alreadyPaid) return c.json({ error: 'This Matric number has already paid for this campaign.' }, 409);
    amountKobo = camp.unitAmountKobo;
    feeKobo = camp.feeKobo;
  } else if (data.domain === 'ticket') {
    const evt = store.ticketEvents.get(data.entityId);
    const tierId = String(data.metadata?.tierId || '');
    const qty = Number(data.metadata?.qty || 1);
    const tier = evt?.tiers.find((t) => t.id === tierId);
    if (!evt || !tier) return c.json({ error: 'Event or ticket tier not found.' }, 404);
    if (!Number.isInteger(qty) || qty <= 0 || qty > 5 || tier.seatsLeft < qty) {
      return c.json({ error: `Only ${tier.seatsLeft} seat(s) left in ${tier.name}.` }, 409);
    }
    amountKobo = tier.priceKobo * qty;
    feeKobo = tier.feeKobo * qty;
  } else if (data.domain === 'print') {
    const job = store.printJobs.get(data.entityId);
    if (!job) return c.json({ error: 'Print job not found.' }, 404);
    // RED-TEAM LOOP 2 FIX: Block paying for expired or unaccepted print jobs
    if (job.lane !== 'unpaid' || (job.lockExpiresAt && job.lockExpiresAt < Date.now())) {
      return c.json({ error: 'Print shop lock expired or job not accepted. Please re-broadcast.' }, 409);
    }
    amountKobo = job.shopAmountKobo;
    feeKobo = job.queueFeeKobo;
  } else if (data.domain === 'note') {
    const note = store.notes.get(data.entityId);
    if (!note) return c.json({ error: 'Class note not found.' }, 404);
    const tier = String(data.metadata?.tier || 'week');
    amountKobo = tier === 'semester' ? note.semesterPriceKobo : note.weekPriceKobo;
    feeKobo = 0;
  } else if (data.domain === 'roommate_unlock') {
    if (!store.roommates.has(data.entityId)) return c.json({ error: 'Roommate listing not found.' }, 404);
    amountKobo = 10000; // ₦100 fixed unlock
    feeKobo = 0;
  } else if (data.domain === 'fyp') {
    amountKobo = 245000; // ₦2,450 (< ₦2,500 Paystack Cliff)
    feeKobo = 0;
  } else {
    amountKobo = 50000;
    feeKobo = 0;
  }

  const ref = `COS-${data.domain.slice(0, 3).toUpperCase()}-${Math.floor(100000 + Math.random() * 900000)}`;
  const payment: PaymentRecord = {
    id: 'pay-' + crypto.randomUUID().slice(0, 8),
    reference: ref,
    paystackReference: null,
    payerUserId: data.payerUserId || null,
    payerName: data.payerName.trim(),
    payerMatric: matric,
    payerPhone: data.payerPhone.trim(),
    domain: data.domain,
    entityId: data.entityId,
    amountKobo,
    feeKobo,
    method: 'paystack',
    status: 'pending',
    metadata: data.metadata || {},
    createdAt: new Date().toISOString(),
    paidAt: null,
  };
  store.payments.set(ref, payment);

  return c.json({
    ok: true,
    reference: ref,
    amountKobo,
    feeKobo,
    totalKobo: amountKobo + feeKobo,
    authorizationUrl: `https://checkout.paystack.com/${ref}`,
    sponsorPayUrl: `${c.env?.FRONTEND_ORIGIN || 'https://campusos.ng'}/pay/${ref}`,
  }, 201);
});

/** Zero-Signup Restore: Lookup unlocked items & receipts by Matric + Phone */
paymentRoutes.post('/payments/restore', async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const matric = String(body.matricNo || '').trim().toUpperCase();
  const phone = String(body.phone || '').trim();
  if (!matric || !phone) return c.json({ error: 'matricNo and phone are required.' }, 400);

  const receipts = Array.from(store.payments.values()).filter(
    (p) => p.status === 'success' && p.payerMatric.toUpperCase() === matric && p.payerPhone === phone
  );
  return c.json({ ok: true, count: receipts.length, receipts });
});

/**
 * SOLE SOURCE OF TRUTH FOR PAYMENTS:
 * Verifies Paystack HMAC-SHA512 signature, enforces strict idempotency on reference,
 * and atomically dispatches to Campaigns, Tickets, Print Jobs, Notes, and Roommate Unlocks.
 */
paymentRoutes.post('/webhooks/paystack', async (c) => {
  const rawBody = await c.req.text();
  const sig = c.req.header('x-paystack-signature');
  // RED-TEAM LOOP 3 FIX: Never fall back to a hardcoded secret in production!
  const secret = c.env?.PAYSTACK_SECRET_KEY;
  if (!secret) return c.json({ error: 'PAYSTACK_SECRET_KEY is not configured.' }, 500);

  const validSig = await verifyPaystackSignature(rawBody, sig, secret);
  if (!validSig) {
    return c.json({ error: 'Invalid Paystack webhook signature.' }, 401);
  }

  const event = JSON.parse(rawBody);
  if (event.event !== 'charge.success') {
    return c.json({ ok: true, ignored: true });
  }

  const ref = String(event.data?.reference || '');
  const payment = store.payments.get(ref);
  if (!payment) return c.json({ error: 'Unknown payment reference.' }, 404);

  // Idempotency guard: if already processed, return 200 immediately without double-issuing!
  if (payment.status === 'success') {
    return c.json({ ok: true, idempotent: true, reference: ref });
  }

  // Verify amount paid matches expected total (amount + fee) to stop tampered checkouts
  const paidAmountKobo = Number(event.data?.amount || 0);
  const expectedTotal = payment.amountKobo + payment.feeKobo;
  if (paidAmountKobo < expectedTotal) {
    payment.status = 'failed';
    return c.json({ error: 'Paid amount is less than required total.' }, 400);
  }

  const nowIso = new Date().toISOString();

  // Domain-specific atomic fulfillment
  if (payment.domain === 'campaign') {
    const camp = store.campaigns.get(payment.entityId);
    if (camp) {
      camp.paidCount += 1;
      store.campaignPayments.push({
        id: 'cp-' + crypto.randomUUID().slice(0, 8),
        campaignId: camp.id,
        paymentId: payment.id,
        studentUserId: payment.payerUserId,
        studentName: payment.payerName,
        studentMatric: payment.payerMatric,
        method: 'paystack',
        reference: payment.reference,
        collectedAt: null,
        collectedBy: null,
        createdAt: nowIso,
      });
      store.chatMessages.push({
        id: 'msg-' + crypto.randomUUID().slice(0, 8),
        chatId: camp.chatId,
        kind: 'receipt',
        senderUserId: payment.payerUserId,
        senderName: payment.payerName,
        senderMatric: payment.payerMatric,
        campaignId: camp.id,
        paymentId: payment.id,
        itemTitle: camp.title,
        note: 'Paid via Paystack',
        amountKobo: payment.amountKobo,
        feeKobo: payment.feeKobo,
        reference: payment.reference,
        createdAt: nowIso,
      });
    }
  } else if (payment.domain === 'print') {
    const job = store.printJobs.get(payment.entityId);
    if (job && job.lane === 'unpaid') {
      job.lane = 'paid';
      job.pickupCode = '#' + (store.nextPickupSeq++);
    }
  } else if (payment.domain === 'note') {
    const tier = String(payment.metadata?.tier || 'week');
    if (payment.payerUserId) {
      store.noteUnlocks.add(`${payment.payerUserId}:${payment.entityId}:${tier}`);
    }
  } else if (payment.domain === 'roommate_unlock') {
    if (payment.payerUserId) {
      store.roommateUnlocks.add(`${payment.entityId}:${payment.payerUserId}`);
    }
  } else if (payment.domain === 'ticket') {
    const evt = store.ticketEvents.get(payment.entityId);
    const tierId = String(payment.metadata?.tierId || '');
    const qty = Number(payment.metadata?.qty || 1);
    const tier = evt?.tiers.find((t) => t.id === tierId);
    if (!evt || !tier || tier.seatsLeft < qty) {
      payment.status = 'failed';
      return c.json({ error: 'Insufficient seats left (oversell prevented).' }, 409);
    }
    tier.seatsLeft -= qty;
    const totalQrs = qty * tier.qtyUnit;
    const orderCode = `TKT-${Math.floor(1000 + Math.random() * 9000)}`;
    const orderId = 'ord-' + crypto.randomUUID().slice(0, 8);
    store.ticketOrders.set(orderId, {
      id: orderId,
      orderCode,
      eventId: evt.id,
      tierId: tier.id,
      buyerUserId: payment.payerUserId || 'guest',
      qty,
      totalQrs,
      forwardedByRepId: (payment.metadata?.forwardedByRepId as string) || null,
      paymentId: payment.id,
    });
    const letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
    for (let i = 0; i < totalQrs; i++) {
      const code = totalQrs > 1 ? `${orderCode}-${letters[i] || (i + 1)}` : orderCode;
      store.tickets.set(code, {
        id: 'tkt-' + crypto.randomUUID().slice(0, 8),
        orderId,
        eventId: evt.id,
        ticketCode: code,
        indexLabel: totalQrs > 1 ? `Ticket ${i + 1} of ${totalQrs}` : 'Single-Use Ticket',
        scannedAt: null,
        scannedBy: null,
      });
    }
  }

  payment.status = 'success';
  payment.paystackReference = ref;
  payment.paidAt = nowIso;

  // Send receipt notification via Brevo (mocked if no API key)
  const payer = payment.payerUserId ? store.users.get(payment.payerUserId) : null;
  if (payer?.email) {
    await sendNotificationEmail(c.env, {
      to: payer.email,
      subject: `CampusOS Receipt Confirmed — ${payment.reference}`,
      html: `<p>Your payment of <strong>₦${(expectedTotal / 100).toLocaleString()}</strong> (${payment.reference}) is confirmed.</p>`,
    });
  }

  return c.json({ ok: true, reference: ref, status: 'success' });
});
