import { Hono } from 'hono';
import type { AppVariables, Bindings } from '../types';
import { store } from '../lib/store';
import { requireAuth } from '../middleware/auth';
import { signQrPayload, verifyQrPayload } from '../lib/crypto';

export const ticketRoutes = new Hono<{ Bindings: Bindings; Variables: AppVariables }>();

ticketRoutes.get('/tickets/events', (c) => {
  return c.json({ ok: true, events: Array.from(store.ticketEvents.values()) });
});

ticketRoutes.get('/tickets/mine', requireAuth, async (c) => {
  const user = c.get('user');
  const qrSecret = c.env?.QR_HMAC_SECRET || 'dev_qr_secret';
  const myOrderIds = new Set(
    Array.from(store.ticketOrders.values())
      .filter((o) => o.buyerUserId === user.id)
      .map((o) => o.id)
  );
  const myTickets = await Promise.all(
    Array.from(store.tickets.values())
      .filter((t) => myOrderIds.has(t.orderId))
      .map(async (t) => ({
        ...t,
        qrPayload: await signQrPayload(t.ticketCode, t.eventId, qrSecret),
      }))
  );
  return c.json({ ok: true, tickets: myTickets });
});

/** Forward live interactive ticket card into a class chat */
ticketRoutes.post('/tickets/events/:eventId/forward', requireAuth, async (c) => {
  const user = c.get('user');
  const evt = store.ticketEvents.get(c.req.param('eventId'));
  if (!evt) return c.json({ error: 'Event not found.' }, 404);
  const body = await c.req.json().catch(() => ({}));
  const chatId = String(body.chatId || '');
  if (!store.chats.has(chatId)) return c.json({ error: 'Target chat not found.' }, 404);

  const msg = {
    id: 'msg-tkt-' + crypto.randomUUID().slice(0, 8),
    chatId,
    kind: 'ticket_card' as const,
    senderUserId: user.id,
    senderName: user.fullName,
    senderMatric: user.matricNo,
    eventId: evt.id,
    itemTitle: evt.title,
    note: evt.eli5Desc,
    amountKobo: Math.min(...evt.tiers.map((t) => t.priceKobo)),
    feeKobo: 0,
    createdAt: new Date().toISOString(),
  };
  store.chatMessages.push(msg);
  return c.json({ ok: true, message: msg }, 201);
});

/** Organizer / Bouncer Door QR Scanner (Blocks forged & duplicate screenshot scans!) */
ticketRoutes.post('/tickets/events/:eventId/door-scan', requireAuth, async (c) => {
  const scanner = c.get('user');
  const evt = store.ticketEvents.get(c.req.param('eventId'));
  if (!evt) return c.json({ error: 'Event not found.' }, 404);
  if (evt.organizerUserId !== scanner.id) {
    return c.json({ error: 'Only vetted event organizers/bouncers can scan door tickets.' }, 403);
  }

  const body = await c.req.json().catch(() => ({}));
  const rawQr = String(body.rawQr || '');
  const qrSecret = c.env?.QR_HMAC_SECRET || 'dev_qr_secret';
  const verified = await verifyQrPayload(rawQr, qrSecret);
  if (!verified.valid || verified.subject !== evt.id.toUpperCase()) {
    return c.json({ status: 'INVALID', error: 'Invalid or forged ticket QR.' }, 400);
  }

  const tkt = store.tickets.get(verified.ref);
  if (!tkt || tkt.eventId !== evt.id) {
    return c.json({ status: 'INVALID', error: 'Ticket code not found for this event.' }, 404);
  }
  if (tkt.scannedAt) {
    return c.json({ status: 'ALREADY_USED', scannedAt: tkt.scannedAt, ticketCode: tkt.ticketCode }, 409);
  }

  tkt.scannedAt = new Date().toISOString();
  tkt.scannedBy = scanner.id;
  return c.json({ status: 'ADMIT', ticketCode: tkt.ticketCode, indexLabel: tkt.indexLabel, scannedAt: tkt.scannedAt });
});
