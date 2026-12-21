# CampusOS v1 Backend — Modular Monolith (Cloudflare Workers + Supabase + Paystack + Brevo)

**₦0/month, zero-domain production backend** covering all 11 mini-apps, `Chats & Pay`, `Print Shop Manager Queue`, `Modular Campus Tickets`, and `2-Tier Progressive Auth`.

## 5-Minute Deploy Checklist (Once You Grab Your Keys)

1. **Supabase (Free):**
   - Create a free project at [supabase.com](https://supabase.com).
   - Open **SQL Editor** → paste and run [`schema.sql`](./schema.sql).
2. **Paystack (Free Test Mode):**
   - Grab `PAYSTACK_PUBLIC_KEY` and `PAYSTACK_SECRET_KEY` from [dashboard.paystack.com](https://dashboard.paystack.com).
   - Paste your deployed Worker URL (`https://campusos-api.<you>.workers.dev/api/v1/webhooks/paystack`) into Paystack's **Webhook URL**.
3. **Brevo (300 Free Emails/Day — Zero Custom Domain):**
   - Grab `BREVO_API_KEY` from [brevo.com](https://www.brevo.com) using your Gmail sender address.
4. **Cloudflare R2 (10 GB Free, ₦0 Egress):**
   - Create bucket `campusos-media` and uncomment `[[r2_buckets]]` in [`wrangler.toml`](./wrangler.toml).
5. **Deploy to Cloudflare Workers:**
   ```bash
   cd backend
   npm install
   npx wrangler secret put SUPABASE_URL
   npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
   npx wrangler secret put PAYSTACK_SECRET_KEY
   npx wrangler secret put BREVO_API_KEY
   npx wrangler secret put QR_HMAC_SECRET
   npm run deploy
   ```

## Local Development & Automated Tests (Zero Keys Needed!)
```bash
npm run typecheck
npm test
```
