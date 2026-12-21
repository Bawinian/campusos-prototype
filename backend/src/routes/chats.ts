import { Hono } from 'hono';
import type { AppVariables, Bindings } from '../types';
import { store } from '../lib/store';
import { requireAuth } from '../middleware/auth';
import { escapeCsvCell, maskMatric, signQrPayload, verifyQrPayload } from '../lib/crypto';

export const chatRoutes = new Hono<{ Bindings: Bindings; Variables: AppVariables }>();

function isChatRep(chatId: string, userId: string): boolean {
  return store.chatMembers.some(
    (m) => m.chatId === chatId && m.userId === userId && (m.role === 'rep' || m.role === 'asst_rep')
  );
}

chatRoutes.get('/chats', requireAuth, (c) => {
  const user = c.get('user');
  const myChatIds = new Set(store.chatMembers.filter((m) => m.userId === user.id).map((m) => m.chatId));
  const chats = Array.from(store.chats.values()).filter((ch) => myChatIds.has(ch.id));
  return c.json({ ok: true, chats });
});

/**
 * STRICT PRIVACY ENFORCEMENT:
 * Other students' receipts NEVER expose full reference or QR payload — only masked social proof.
 * Only the receipt owner gets their signed QR payload; Reps see verification metadata.
 */
function isChatMember(chatId: string, userId: string): boolean {
  return store.chatMembers.some((m) => m.chatId === chatId && m.userId === userId);
}

chatRoutes.get('/chats/:chatId/messages', requireAuth, async (c) => {
  const user = c.get('user');
  const chatId = c.req.param('chatId');
  if (!isChatMember(chatId, user.id)) {
    return c.json({ error: 'You are not a member of this class chat.' }, 403);
  }
  const isRep = isChatRep(chatId, user.id);
  const qrSecret = c.env?.QR_HMAC_SECRET || 'dev_qr_secret';

  const rawMsgs = store.chatMessages.filter((m) => m.chatId === chatId);
  const messages = await Promise.all(
    rawMsgs.map(async (m) => {
      if (m.kind === 'receipt') {
        const isMine = m.senderUserId === user.id;
        if (!isMine && !isRep) {
          return {
            ...m,
            senderMatric: maskMatric(m.senderMatric),
            reference: undefined,
            qrPayload: undefined,
            privacyMasked: true,
          };
        }
        if (isMine && m.reference) {
          return {
            ...m,
            qrPayload: await signQrPayload(m.reference, m.senderMatric, qrSecret),
          };
        }
      }
      return m;
    })
  );

  return c.json({ ok: true, isRep, messages });
});

chatRoutes.post('/chats/:chatId/announcements', requireAuth, async (c) => {
  const user = c.get('user');
  const chatId = c.req.param('chatId');
  if (!isChatRep(chatId, user.id)) {
    return c.json({ error: 'Only Course Reps & Asst. Reps can post official announcements.' }, 403);
  }
  const body = await c.req.json().catch(() => ({}));
  const text = String(body.text || '').trim();
  if (!text) return c.json({ error: 'Announcement text is required.' }, 400);

  const msg = {
    id: 'msg-ann-' + crypto.randomUUID().slice(0, 8),
    chatId,
    kind: 'announcement' as const,
    senderUserId: user.id,
    senderName: user.fullName,
    senderMatric: 'Course Rep',
    itemTitle: 'Official Announcement',
    note: text,
    mediaUrl: body.mediaUrl || null,
    amountKobo: 0,
    feeKobo: 0,
    createdAt: new Date().toISOString(),
  };
  store.chatMessages.push(msg);
  return c.json({ ok: true, message: msg }, 201);
});

/** Per-campaign isolated Paid Table (read-only masked for students, full for Reps) */
chatRoutes.get('/campaigns/:campaignId/paid-table', requireAuth, (c) => {
  const user = c.get('user');
  const camp = store.campaigns.get(c.req.param('campaignId'));
  if (!camp) return c.json({ error: 'Campaign not found.' }, 404);

  const isRep = isChatRep(camp.chatId, user.id);
  const rows = store.campaignPayments
    .filter((cp) => cp.campaignId === camp.id)
    .map((cp) => ({
      studentName: cp.studentName,
      studentMatric: isRep || cp.studentUserId === user.id ? cp.studentMatric : maskMatric(cp.studentMatric),
      method: isRep ? cp.method : undefined,
      collectedAt: isRep ? cp.collectedAt : undefined,
    }));

  return c.json({ ok: true, campaignTitle: camp.title, isRep, rows });
});

/** Per-campaign Excel CSV export (Rep only, strictly filtered by campaignId + formula-injection safe) */
chatRoutes.get('/campaigns/:campaignId/export.csv', requireAuth, (c) => {
  const user = c.get('user');
  const camp = store.campaigns.get(c.req.param('campaignId'));
  if (!camp) return c.json({ error: 'Campaign not found.' }, 404);
  if (!isChatRep(camp.chatId, user.id)) {
    return c.json({ error: 'Only Course Reps can export Excel (.csv) lists.' }, 403);
  }

  const rows = store.campaignPayments
    .filter((cp) => cp.campaignId === camp.id)
    .map((cp) => [
      escapeCsvCell(cp.studentName),
      escapeCsvCell(cp.studentMatric),
      escapeCsvCell(camp.title),
      escapeCsvCell(cp.method),
      escapeCsvCell(camp.unitAmountKobo / 100),
      escapeCsvCell(cp.collectedAt || 'Pending'),
    ].join(','));

  const csv = ['Name,Matric,Item,Method,AmountNGN,Collected', ...rows].join('\n');
  return c.text(csv, 200, { 'content-type': 'text/csv; charset=utf-8' });
});

/** Rep Offline Handout QR Verification (Blocks forged & duplicate scans) */
chatRoutes.post('/campaigns/:campaignId/qr-verify', requireAuth, async (c) => {
  const user = c.get('user');
  const camp = store.campaigns.get(c.req.param('campaignId'));
  if (!camp) return c.json({ error: 'Campaign not found.' }, 404);
  if (!isChatRep(camp.chatId, user.id)) return c.json({ error: 'Course Rep access required.' }, 403);

  const body = await c.req.json().catch(() => ({}));
  const rawQr = String(body.rawQr || '');
  const qrSecret = c.env?.QR_HMAC_SECRET || 'dev_qr_secret';
  const verified = await verifyQrPayload(rawQr, qrSecret);
  if (!verified.valid) return c.json({ status: 'INVALID', error: 'Forged or malformed QR signature.' }, 400);

  const cp = store.campaignPayments.find(
    (x) => x.campaignId === camp.id && x.reference.toUpperCase() === verified.ref
  );
  if (!cp) return c.json({ status: 'INVALID', error: 'Receipt not found in this campaign.' }, 404);
  if (cp.collectedAt) {
    return c.json({ status: 'DUPLICATE', collectedAt: cp.collectedAt, studentName: cp.studentName }, 409);
  }

  cp.collectedAt = new Date().toISOString();
  cp.collectedBy = user.id;
  return c.json({ status: 'VALID', studentName: cp.studentName, studentMatric: cp.studentMatric, collectedAt: cp.collectedAt });
});
