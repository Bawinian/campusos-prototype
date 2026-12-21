import { beforeEach, describe, expect, it } from 'vitest';
import { app, expireStaleLocks } from '../src/index';
import { resetStore, store } from '../src/lib/store';
import { hmacHex } from '../src/lib/crypto';
import { sentEmailsLog } from '../src/lib/email';

const TEST_ENV = {
  PAYSTACK_SECRET_KEY: 'test_paystack_secret',
  QR_HMAC_SECRET: 'dev_qr_secret',
  FRONTEND_ORIGIN: 'https://campusos-prototype.pages.dev',
};

async function req(path: string, init: RequestInit = {}) {
  return app.request(path, init, TEST_ENV);
}

async function json<T = any>(r: Response): Promise<T> {
  return (await r.json()) as T;
}

async function firePaystackWebhook(reference: string, amountKobo: number, secret = TEST_ENV.PAYSTACK_SECRET_KEY) {
  const payload = JSON.stringify({ event: 'charge.success', data: { reference, amount: amountKobo } });
  const sig = await hmacHex('SHA-512', secret, payload);
  return req('/api/v1/webhooks/paystack', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-paystack-signature': sig },
    body: payload,
  });
}

describe('CampusOS v1 Modular Monolith Backend (with 3 Red-Team Loops)', () => {
  beforeEach(() => {
    resetStore();
    sentEmailsLog.length = 0;
  });

  it('1. Health check returns ok', async () => {
    const res = await req('/health');
    expect(res.status).toBe(200);
    expect(await json(res)).toMatchObject({ ok: true, service: 'campusos-api' });
  });

  it('2. 2-Tier Auth: blocks non-.edu.ng spoofing, non-Rep vouch, auto-deletes ID photo, enforces Blue Tick', async () => {
    // Unverified Tier 1 user (Zainab) is soft-gated from posting an errand
    const blocked = await req('/api/v1/errands', {
      method: 'POST',
      headers: { authorization: 'Bearer user-zainab', 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'Buy Gala', route: 'Gate 2 -> Hostel B', tipKobo: 40000, payMode: 'whatsapp_first' }),
    });
    expect(blocked.status).toBe(403);
    expect((await json(blocked)).code).toBe('TIER2_REQUIRED');

    // Red-Team Loop 1: Non-rep vendor cannot be targeted for Rep Vouch
    const fakeRep = await req('/api/v1/me/verify/rep-vouch', {
      method: 'POST',
      headers: { authorization: 'Bearer user-zainab', 'content-type': 'application/json' },
      body: JSON.stringify({ targetRepId: 'user-shop1' }),
    });
    expect(fakeRep.status).toBe(404);

    // Spoofed Gmail rejected on .edu.ng endpoint
    const spoof = await req('/api/v1/me/verify/edu-email', {
      method: 'POST',
      headers: { authorization: 'Bearer user-zainab', 'content-type': 'application/json' },
      body: JSON.stringify({ eduEmail: 'zainab@gmail.com' }),
    });
    expect(spoof.status).toBe(400);

    // ID photo upload grants Blue Tick AND auto-deletes temp R2 key (NDPR)
    const idOk = await req('/api/v1/me/verify/id-photo', {
      method: 'POST',
      headers: { authorization: 'Bearer user-zainab', 'content-type': 'application/json' },
      body: JSON.stringify({ r2TempPhotoKey: 'temp-id/zainab-id.jpg' }),
    });
    expect(idOk.status).toBe(200);
    expect(store.deletedR2Keys).toContain('temp-id/zainab-id.jpg');

    // Now Zainab can post an errand!
    const allowed = await req('/api/v1/errands', {
      method: 'POST',
      headers: { authorization: 'Bearer user-zainab', 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'Buy Gala', route: 'Gate 2 -> Hostel B', tipKobo: 40000, payMode: 'whatsapp_first' }),
    });
    expect(allowed.status).toBe(201);
  });

  it('3. Paystack Webhook: server-side pricing authority, rejects bad sig/tampered amount, strictly idempotent', async () => {
    const initRes = await req('/api/v1/payments/initialize', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        domain: 'campaign',
        entityId: 'camp-300l-dues',
        payerUserId: 'user-tunde',
        payerName: 'Tunde Balogun',
        payerMatric: 'AFIT/2023/0419',
        payerPhone: '0803-555-0192',
      }),
    });
    expect(initRes.status).toBe(201);
    const initData = await json(initRes);
    // Server authoritatively sets ₦1,500 + ₦100 = ₦1,600 (160000 kobo)
    expect(initData.totalKobo).toBe(160000);

    // Bad signature -> 401
    expect((await firePaystackWebhook(initData.reference, 160000, 'wrong_secret')).status).toBe(401);

    // Tampered lower amount -> 400
    expect((await firePaystackWebhook(initData.reference, 10000)).status).toBe(400);

    // Valid webhook -> 200 & increments paidCount from 1 to 2
    expect((await firePaystackWebhook(initData.reference, 160000)).status).toBe(200);
    expect(store.campaigns.get('camp-300l-dues')?.paidCount).toBe(2);
    expect(sentEmailsLog.length).toBe(1);

    // Duplicate webhook replay -> 200 idempotent, paidCount stays 2!
    const ok2 = await firePaystackWebhook(initData.reference, 160000);
    expect(ok2.status).toBe(200);
    expect((await json(ok2)).idempotent).toBe(true);
    expect(store.campaigns.get('camp-300l-dues')?.paidCount).toBe(2);
  });

  it('4. Chats & Pay Privacy, Non-Member Guard, CSV Injection Protection & Handout QR', async () => {
    // Red-Team Loop 2: Non-member (user-shop1) blocked from snooping 300L Engineering chat
    const snoop = await req('/api/v1/chats/chat-300l/messages', {
      headers: { authorization: 'Bearer user-shop1' },
    });
    expect(snoop.status).toBe(403);

    // Zainab fetches chat: sees her own signed QR
    const zRes = await req('/api/v1/chats/chat-300l/messages', {
      headers: { authorization: 'Bearer user-zainab' },
    });
    const zData = await json(zRes);
    const zainabRec = zData.messages.find((m: any) => m.id === 'msg-zainab-rec');
    expect(zainabRec.qrPayload).toBeTruthy();

    // Course Rep verifies Zainab's signed QR -> VALID, second scan -> DUPLICATE (409)
    const scan1 = await req('/api/v1/campaigns/camp-300l-dues/qr-verify', {
      method: 'POST',
      headers: { authorization: 'Bearer user-chidi', 'content-type': 'application/json' },
      body: JSON.stringify({ rawQr: zainabRec.qrPayload }),
    });
    expect(scan1.status).toBe(200);
    expect((await json(scan1)).status).toBe('VALID');

    const scan2 = await req('/api/v1/campaigns/camp-300l-dues/qr-verify', {
      method: 'POST',
      headers: { authorization: 'Bearer user-chidi', 'content-type': 'application/json' },
      body: JSON.stringify({ rawQr: zainabRec.qrPayload }),
    });
    expect(scan2.status).toBe(409);
    expect((await json(scan2)).status).toBe('DUPLICATE');

    // Red-Team Loop 3: CSV Formula Injection Neutralization
    store.campaignPayments.push({
      id: 'cp-evil',
      campaignId: 'camp-300l-dues',
      paymentId: 'pay-evil',
      studentUserId: null,
      studentName: '=CMD|"/C calc"!A0',
      studentMatric: 'AFIT/2023/9999',
      method: 'cash',
      reference: 'COS-EVIL-1',
      collectedAt: null,
      collectedBy: null,
      createdAt: new Date().toISOString(),
    });
    const csvRes = await req('/api/v1/campaigns/camp-300l-dues/export.csv', {
      headers: { authorization: 'Bearer user-chidi' },
    });
    const csvText = await csvRes.text();
    expect(csvText).toContain(`"'=CMD|""/C calc""!A0"`);
  });

  it('5. Print Shop Race Condition: 1 shop wins, unpaid print blocked, expired lock blocks payment', async () => {
    const bRes = await req('/api/v1/print/jobs/broadcast', {
      method: 'POST',
      headers: { authorization: 'Bearer user-tunde', 'content-type': 'application/json' },
      body: JSON.stringify({
        fileName: 'AEE_304.pdf',
        r2PdfKey: 'pdfs/aee304.pdf',
        pages: 10,
        copies: 1,
        isColor: false,
        isDuplex: true,
        isSpiral: false,
        shopIds: ['shop-degrace', 'shop-blessed'],
      }),
    });
    expect(bRes.status).toBe(201);
    const { job } = await json(bRes);

    // Shop 1 claims -> 200; Shop 2 races -> 409!
    expect((await req(`/api/v1/operator/print/jobs/${job.id}/accept`, { method: 'POST', headers: { authorization: 'Bearer user-shop1' } })).status).toBe(200);
    expect((await req(`/api/v1/operator/print/jobs/${job.id}/accept`, { method: 'POST', headers: { authorization: 'Bearer user-shop2' } })).status).toBe(409);

    // Operator tries to print BEFORE Paystack payment -> blocked (409)!
    expect((await req(`/api/v1/operator/print/jobs/${job.id}/print-sent`, { method: 'POST', headers: { authorization: 'Bearer user-shop1' } })).status).toBe(409);

    // Cron expires unpaid lock after 5 mins -> paying expired job is blocked (409)!
    expect(expireStaleLocks(Date.now() + 6 * 60 * 1000)).toBe(1);
    const latePay = await req('/api/v1/payments/initialize', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        domain: 'print',
        entityId: job.id,
        payerUserId: 'user-tunde',
        payerName: 'Tunde Balogun',
        payerMatric: 'AFIT/2023/0419',
        payerPhone: '0803-555-0192',
      }),
    });
    expect(latePay.status).toBe(409);
  });

  it('6. Modular Tickets: Table of 5 issues 5 separate single-use QRs, blocks overselling & screenshot reuse', async () => {
    // Oversell attempt: 3 VIP seats when only 2 left -> 409
    const oversell = await req('/api/v1/payments/initialize', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        domain: 'ticket',
        entityId: 'evt-fyb-dinner',
        payerUserId: 'user-tunde',
        payerName: 'Tunde Balogun',
        payerMatric: 'AFIT/2023/0419',
        payerPhone: '0803-555-0192',
        metadata: { tierId: 'vip', qty: 3 },
      }),
    });
    expect(oversell.status).toBe(409);

    // Buy 1 Squad Table of 5 -> generates 5 separate single-use QRs!
    const initTbl = await req('/api/v1/payments/initialize', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        domain: 'ticket',
        entityId: 'evt-fyb-dinner',
        payerUserId: 'user-tunde',
        payerName: 'Tunde Balogun',
        payerMatric: 'AFIT/2023/0419',
        payerPhone: '0803-555-0192',
        metadata: { tierId: 'tbl5', qty: 1 },
      }),
    });
    const { reference, totalKobo } = await json(initTbl);
    expect(totalKobo).toBe(2850000);
    expect((await firePaystackWebhook(reference, totalKobo)).status).toBe(200);

    const mine = await req('/api/v1/tickets/mine', { headers: { authorization: 'Bearer user-tunde' } });
    const { tickets } = await json(mine);
    expect(tickets.length).toBe(5);

    // Door scan Ticket A -> ADMIT; duplicate screenshot -> ALREADY_USED (409)
    const admit = await req('/api/v1/tickets/events/evt-fyb-dinner/door-scan', {
      method: 'POST',
      headers: { authorization: 'Bearer user-chidi', 'content-type': 'application/json' },
      body: JSON.stringify({ rawQr: tickets[0].qrPayload }),
    });
    expect(admit.status).toBe(200);
    expect((await json(admit)).status).toBe('ADMIT');

    const dupe = await req('/api/v1/tickets/events/evt-fyb-dinner/door-scan', {
      method: 'POST',
      headers: { authorization: 'Bearer user-chidi', 'content-type': 'application/json' },
      body: JSON.stringify({ rawQr: tickets[0].qrPayload }),
    });
    expect(dupe.status).toBe(409);
    expect((await json(dupe)).status).toBe('ALREADY_USED');
  });

  it('7. Roommate Phone Privacy & Weekly Class Notes Gate: hidden until Paystack unlock', async () => {
    const rmBefore = await req('/api/v1/roommates', { headers: { authorization: 'Bearer user-tunde' } });
    expect((await json(rmBefore)).listings[0].ownerPhone).toBeUndefined();

    const noteLocked = await req('/api/v1/notes/note-mth301/reader', { headers: { authorization: 'Bearer user-tunde' } });
    expect(noteLocked.status).toBe(403);

    // Unlock roommate for ₦100 via Paystack webhook
    const initRm = await req('/api/v1/payments/initialize', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        domain: 'roommate_unlock',
        entityId: 'rm-1',
        payerUserId: 'user-tunde',
        payerName: 'Tunde Balogun',
        payerMatric: 'AFIT/2023/0419',
        payerPhone: '0803-555-0192',
      }),
    });
    const { reference, totalKobo } = await json(initRm);
    expect(totalKobo).toBe(10000);
    await firePaystackWebhook(reference, totalKobo);

    const rmAfter = await req('/api/v1/roommates', { headers: { authorization: 'Bearer user-tunde' } });
    expect((await json(rmAfter)).listings[0].ownerPhone).toBe('0809-221-4401');
  });
});
