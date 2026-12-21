import { Hono } from 'hono';
import { cors } from 'hono/cors';
import type { AppVariables, Bindings } from './types';
import { authRoutes } from './routes/auth';
import { paymentRoutes } from './routes/payments';
import { chatRoutes } from './routes/chats';
import { printRoutes } from './routes/print';
import { ticketRoutes } from './routes/tickets';
import { hustleRoutes } from './routes/hustle';
import { academicRoutes } from './routes/academics';
import { store } from './lib/store';

export const app = new Hono<{ Bindings: Bindings; Variables: AppVariables }>();

app.use('*', cors({
  origin: (origin, c) => {
    const allowed = c.env?.FRONTEND_ORIGIN || '*';
    return allowed === '*' ? (origin || '*') : allowed;
  },
  allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization', 'x-paystack-signature'],
}));

app.get('/health', (c) => c.json({ ok: true, service: 'campusos-api', version: '1.0.0' }));

app.route('/api/v1', authRoutes);
app.route('/api/v1', paymentRoutes);
app.route('/api/v1', chatRoutes);
app.route('/api/v1', printRoutes);
app.route('/api/v1', ticketRoutes);
app.route('/api/v1', hustleRoutes);
app.route('/api/v1', academicRoutes);

/** Cloudflare Workers Scheduled Cron: Expire 5-min unpaid print locks */
export function expireStaleLocks(nowMs = Date.now()): number {
  let expiredCount = 0;
  for (const job of store.printJobs.values()) {
    if (job.lane === 'unpaid' && job.lockExpiresAt && job.lockExpiresAt <= nowMs) {
      job.lane = 'expired';
      expiredCount += 1;
    }
  }
  return expiredCount;
}

export default {
  fetch: app.fetch,
  scheduled(_event: ScheduledEvent, _env: Bindings, ctx: ExecutionContext) {
    ctx.waitUntil(Promise.resolve(expireStaleLocks()));
  },
};
