import { Hono } from 'hono';
import { z } from 'zod';
import type { AppVariables, Bindings } from '../types';
import { store } from '../lib/store';
import { requireAuth, requireBlueTick } from '../middleware/auth';

export const hustleRoutes = new Hono<{ Bindings: Bindings; Variables: AppVariables }>();

const errandSchema = z.object({
  title: z.string().min(3),
  route: z.string().min(3),
  tipKobo: z.number().int().min(20000),
  payMode: z.enum(['whatsapp_first', 'pay_on_delivery']),
});

const declutterSchema = z.object({
  title: z.string().min(2),
  condition: z.string().default('Neatly Used'),
  priceKobo: z.number().int().min(50000),
  location: z.string().min(2),
});

const roommateSchema = z.object({
  lodgeTitle: z.string().min(3),
  budgetKobo: z.number().int().positive(),
  requiredTags: z.array(z.string()).length(4),
  optionalTags: z.array(z.string()).max(3).default([]),
  description: z.string().min(5),
});

// Errands (Posting requires Tier 2 Blue Tick)
hustleRoutes.get('/errands', (c) => c.json({ ok: true, errands: Array.from(store.errands.values()) }));

hustleRoutes.post('/errands', requireAuth, requireBlueTick, async (c) => {
  const user = c.get('user');
  const parsed = errandSchema.safeParse(await c.req.json().catch(() => ({})));
  if (!parsed.success) return c.json({ error: 'Invalid errand.', details: parsed.error.flatten() }, 400);
  const errand = {
    id: 'err-' + crypto.randomUUID().slice(0, 8),
    posterUserId: user.id,
    ...parsed.data,
    status: 'open' as const,
    approvedRunnerId: null,
  };
  store.errands.set(errand.id, errand);
  return c.json({ ok: true, errand }, 201);
});

// Declutter (Posting requires Tier 2 Blue Tick)
hustleRoutes.get('/declutter', (c) => c.json({ ok: true, items: Array.from(store.declutter.values()) }));

hustleRoutes.post('/declutter', requireAuth, requireBlueTick, async (c) => {
  const user = c.get('user');
  const parsed = declutterSchema.safeParse(await c.req.json().catch(() => ({})));
  if (!parsed.success) return c.json({ error: 'Invalid item.', details: parsed.error.flatten() }, 400);
  const item = {
    id: 'dec-' + crypto.randomUUID().slice(0, 8),
    sellerUserId: user.id,
    ...parsed.data,
    isSold: false,
  };
  store.declutter.set(item.id, item);
  return c.json({ ok: true, item }, 201);
});

// Roommate & Lodge Matcher (STRICT PHONE PRIVACY UNTIL ₦100 UNLOCK!)
hustleRoutes.get('/roommates', requireAuth, (c) => {
  const user = c.get('user');
  const listings = Array.from(store.roommates.values()).map((r) => {
    const unlocked = r.ownerUserId === user.id || store.roommateUnlocks.has(`${r.id}:${user.id}`);
    return {
      ...r,
      unlocked,
      ownerPhone: unlocked ? r.ownerPhone : undefined,
    };
  });
  return c.json({ ok: true, listings });
});

hustleRoutes.post('/roommates', requireAuth, requireBlueTick, async (c) => {
  const user = c.get('user');
  const parsed = roommateSchema.safeParse(await c.req.json().catch(() => ({})));
  if (!parsed.success) return c.json({ error: 'Invalid lodge listing.', details: parsed.error.flatten() }, 400);
  const listing = {
    id: 'rm-' + crypto.randomUUID().slice(0, 8),
    ownerUserId: user.id,
    ownerName: user.fullName,
    ownerPhone: user.whatsappPhone,
    ...parsed.data,
    isTaken: false,
  };
  store.roommates.set(listing.id, listing);
  return c.json({ ok: true, listing }, 201);
});
