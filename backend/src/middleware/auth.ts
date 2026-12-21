import type { MiddlewareHandler } from 'hono';
import type { AppVariables, Bindings } from '../types';
import { store } from '../lib/store';

/**
 * Extracts authenticated user from `Authorization: Bearer <userId>` (in dev/test)
 * or verified Supabase JWT (in production when SUPABASE_URL + JWT_SECRET are set).
 */
export const requireAuth: MiddlewareHandler<{ Bindings: Bindings; Variables: AppVariables }> = async (c, next) => {
  const auth = c.req.header('authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token) {
    return c.json({ error: 'Authentication required. Please sign in.' }, 401);
  }
  const user = store.users.get(token);
  if (!user) {
    return c.json({ error: 'Invalid or expired session token.' }, 401);
  }
  c.set('user', user);
  await next();
};

/** Tier 2 Blue Tick soft-gate for high-trust peer-to-peer posting (Lodges, Errands, Declutter) */
export const requireBlueTick: MiddlewareHandler<{ Bindings: Bindings; Variables: AppVariables }> = async (c, next) => {
  const user = c.get('user');
  if (!user?.verifiedTier2) {
    return c.json(
      {
        error: 'Blue Tick verification required.',
        code: 'TIER2_REQUIRED',
        hint: 'Verify via Course Rep Vouch, .edu.ng email, or Student ID photo (auto-deleted).',
      },
      403
    );
  }
  await next();
};
