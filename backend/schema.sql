-- ============================================================================
-- CampusOS v1 — Complete Production PostgreSQL Schema (Supabase Ready)
-- Includes: All 11 Mini-Apps, Chats & Pay, Print Shop Queue, 2-Tier Auth,
--           Global Idempotent Payments Ledger, Atomic RPCs, and RLS Policies.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. AUTH, USERS, VERIFICATION & GLOBAL PAYMENTS LEDGER
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  id_type TEXT NOT NULL DEFAULT 'matric' CHECK (id_type IN ('matric', 'jamb')),
  matric_no TEXT UNIQUE NOT NULL,
  matric_edit_count INT NOT NULL DEFAULT 0,
  level TEXT NOT NULL CHECK (level IN ('100L', '200L', '300L', '400L', '500L')),
  dept TEXT NOT NULL,
  whatsapp_phone TEXT NOT NULL,
  avatar_url TEXT,
  verified_tier2 BOOLEAN NOT NULL DEFAULT FALSE,
  verified_via TEXT,
  paystack_subaccount_code TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS verification_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  method TEXT NOT NULL CHECK (method IN ('rep_vouch', 'edu_email', 'id_photo')),
  target_rep_id UUID REFERENCES users(id),
  edu_email TEXT,
  r2_temp_photo_key TEXT, -- Hard-deleted from R2 immediately after resolve
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  resolved_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference TEXT UNIQUE NOT NULL,
  paystack_reference TEXT UNIQUE,
  payer_user_id UUID REFERENCES users(id),
  payer_name TEXT NOT NULL,
  payer_matric TEXT NOT NULL,
  payer_phone TEXT NOT NULL,
  domain TEXT NOT NULL CHECK (domain IN (
    'campaign', 'note', 'print', 'pq', 'tutor_group', 'tutor_lock',
    'fyp', 'ticket', 'errand_tip', 'roommate_unlock'
  )),
  entity_id UUID NOT NULL,
  amount_kobo INT NOT NULL CHECK (amount_kobo >= 0),
  fee_kobo INT NOT NULL DEFAULT 0 CHECK (fee_kobo >= 0),
  method TEXT NOT NULL DEFAULT 'paystack' CHECK (method IN ('paystack', 'cash')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'success', 'failed')),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  paid_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_payments_restore ON payments (UPPER(payer_matric), payer_phone) WHERE status = 'success';

-- ----------------------------------------------------------------------------
-- 2. CHATS & PAY (5 MESSAGE SPECIES, CAMPAIGNS, PAID TABLE, QR)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS chats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type TEXT NOT NULL CHECK (type IN ('group', 'direct', 'print_shop', 'errands')),
  name TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  avatar_initials TEXT NOT NULL DEFAULT 'CO',
  avatar_icon TEXT,
  avatar_photo TEXT,
  avatar_bg TEXT NOT NULL DEFAULT '#00703c',
  last_activity_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS chat_members (
  chat_id UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'rep', 'asst_rep', 'shop_operator', 'tutor')),
  PRIMARY KEY (chat_id, user_id)
);

CREATE TABLE IF NOT EXISTS course_reps (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  nickname TEXT NOT NULL DEFAULT '',
  aliases TEXT[] NOT NULL DEFAULT '{}',
  dept_label TEXT NOT NULL,
  primary_chat_id UUID REFERENCES chats(id)
);

CREATE TABLE IF NOT EXISTS payment_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_id UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES users(id),
  title TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  unit_amount_kobo INT NOT NULL CHECK (unit_amount_kobo > 0),
  fee_kobo INT NOT NULL DEFAULT 10000,
  fee_label TEXT NOT NULL DEFAULT 'fee',
  audience TEXT NOT NULL DEFAULT 'mandatory' CHECK (audience IN ('mandatory', 'optional', 'selected')),
  audience_label TEXT NOT NULL DEFAULT 'Everyone in group (Mandatory)',
  selected_note TEXT,
  total_students INT NOT NULL DEFAULT 240,
  paid_count INT NOT NULL DEFAULT 0,
  pay_slug TEXT UNIQUE NOT NULL,
  paystack_subaccount TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS campaign_dismissals (
  campaign_id UUID NOT NULL REFERENCES payment_campaigns(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  dismissed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (campaign_id, user_id)
);

CREATE TABLE IF NOT EXISTS campaign_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES payment_campaigns(id) ON DELETE CASCADE,
  payment_id UUID NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
  student_user_id UUID REFERENCES users(id),
  student_name TEXT NOT NULL,
  student_matric TEXT NOT NULL,
  method TEXT NOT NULL CHECK (method IN ('paystack', 'cash')),
  recorded_by UUID REFERENCES users(id),
  reference TEXT UNIQUE NOT NULL,
  collected_at TIMESTAMPTZ,
  collected_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (campaign_id, student_matric)
);

-- ----------------------------------------------------------------------------
-- 3. WEEKLY CLASS NOTES & AI MNEMONICS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS class_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_code TEXT NOT NULL,
  week_label TEXT NOT NULL,
  title TEXT NOT NULL,
  scholar_user_id UUID NOT NULL REFERENCES users(id),
  scholar_label TEXT NOT NULL,
  rep_user_id UUID NOT NULL REFERENCES users(id),
  rep_label TEXT NOT NULL,
  preview_image_url TEXT,
  week_price_kobo INT NOT NULL DEFAULT 10000,
  semester_price_kobo INT NOT NULL DEFAULT 60000,
  pages_count INT NOT NULL DEFAULT 1,
  summary_pages JSONB NOT NULL DEFAULT '[]'::jsonb,
  mnemonics JSONB NOT NULL DEFAULT '[]'::jsonb,
  r2_pdf_key TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS note_unlocks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_code TEXT NOT NULL,
  note_id UUID REFERENCES class_notes(id) ON DELETE CASCADE,
  tier TEXT NOT NULL CHECK (tier IN ('week', 'semester')),
  payment_id UUID NOT NULL REFERENCES payments(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, note_id, tier)
);

-- ----------------------------------------------------------------------------
-- 4. PRINT FROM BED + PRINT SHOP MANAGER QUEUE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS print_shops (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  location TEXT NOT NULL,
  operator_user_id UUID NOT NULL REFERENCES users(id),
  chat_id UUID REFERENCES chats(id),
  is_open BOOLEAN NOT NULL DEFAULT TRUE,
  paused_reason TEXT,
  wait_label TEXT NOT NULL DEFAULT '5 min wait',
  bw_rate_kobo INT NOT NULL DEFAULT 5000,
  color_rate_kobo INT NOT NULL DEFAULT 15000,
  paystack_subaccount TEXT
);

CREATE TABLE IF NOT EXISTS print_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_user_id UUID NOT NULL REFERENCES users(id),
  student_name TEXT NOT NULL,
  student_matric TEXT NOT NULL,
  student_phone TEXT NOT NULL,
  file_name TEXT NOT NULL,
  r2_pdf_key TEXT NOT NULL,
  pages INT NOT NULL CHECK (pages > 0),
  copies INT NOT NULL DEFAULT 1 CHECK (copies > 0),
  is_color BOOLEAN NOT NULL DEFAULT FALSE,
  is_duplex BOOLEAN NOT NULL DEFAULT FALSE,
  is_spiral BOOLEAN NOT NULL DEFAULT FALSE,
  shop_amount_kobo INT NOT NULL CHECK (shop_amount_kobo > 0),
  queue_fee_kobo INT NOT NULL DEFAULT 10000,
  lane TEXT NOT NULL DEFAULT 'incoming' CHECK (lane IN ('incoming', 'unpaid', 'paid', 'ready', 'done', 'expired')),
  accepted_shop_id UUID REFERENCES print_shops(id),
  lock_expires_at TIMESTAMPTZ,
  payment_id UUID REFERENCES payments(id),
  pickup_code TEXT,
  print_sent BOOLEAN NOT NULL DEFAULT FALSE,
  handed_over_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS print_job_targets (
  job_id UUID NOT NULL REFERENCES print_jobs(id) ON DELETE CASCADE,
  shop_id UUID NOT NULL REFERENCES print_shops(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pinged' CHECK (status IN ('pinged', 'declined', 'won', 'lost')),
  PRIMARY KEY (job_id, shop_id)
);

-- ----------------------------------------------------------------------------
-- 5. PAST QUESTIONS & CBT
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS pq_courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  meta TEXT NOT NULL DEFAULT '',
  price_kobo INT NOT NULL DEFAULT 50000
);

CREATE TABLE IF NOT EXISTS pq_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES pq_courses(id) ON DELETE CASCADE,
  question_text TEXT NOT NULL,
  options JSONB NOT NULL,
  correct_index INT NOT NULL CHECK (correct_index BETWEEN 0 AND 3),
  explanation TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS pq_unlocks (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES pq_courses(id) ON DELETE CASCADE,
  referred_rep_id UUID REFERENCES users(id),
  payment_id UUID NOT NULL REFERENCES payments(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, course_id)
);

CREATE TABLE IF NOT EXISTS cbt_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES pq_courses(id) ON DELETE CASCADE,
  score INT NOT NULL,
  total INT NOT NULL,
  percentage INT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 6. PEER TUTORING (GROUP CLASSES + ON-DEMAND REQUESTS)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tutor_classes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tutor_user_id UUID NOT NULL REFERENCES users(id),
  course_code TEXT NOT NULL,
  title TEXT NOT NULL,
  schedule_label TEXT NOT NULL,
  price_kobo INT NOT NULL CHECK (price_kobo > 0),
  fee_kobo INT NOT NULL DEFAULT 10000,
  max_seats INT NOT NULL CHECK (max_seats > 0),
  seats_left INT NOT NULL CHECK (seats_left >= 0),
  chat_id UUID REFERENCES chats(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tutor_bookings (
  class_id UUID NOT NULL REFERENCES tutor_classes(id) ON DELETE CASCADE,
  student_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  payment_id UUID NOT NULL REFERENCES payments(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (class_id, student_user_id)
);

CREATE TABLE IF NOT EXISTS tutor_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_code TEXT NOT NULL,
  topic TEXT NOT NULL,
  budget_kobo INT NOT NULL CHECK (budget_kobo > 0),
  format TEXT NOT NULL CHECK (format IN ('1-on-1 Private', 'Open to Split (2-4 students)')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'offer_sent', 'locked', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tutor_offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id UUID NOT NULL REFERENCES tutor_requests(id) ON DELETE CASCADE,
  tutor_user_id UUID NOT NULL REFERENCES users(id),
  note TEXT NOT NULL,
  booking_lock_kobo INT NOT NULL DEFAULT 20000,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'locked', 'declined')),
  payment_id UUID REFERENCES payments(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 7. SIWES & FYP FORMATTER
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS siwes_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  raw_notes TEXT NOT NULL,
  formatted_entry TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS clearance_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  office_name TEXT NOT NULL,
  is_done BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS fyp_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  template TEXT NOT NULL CHECK (template IN ('IEEE', 'APA7', 'Harvard')),
  original_file_name TEXT NOT NULL,
  r2_input_key TEXT NOT NULL,
  page_count INT NOT NULL DEFAULT 1,
  amount_kobo INT NOT NULL DEFAULT 245000, -- Strictly < ₦2,500 Paystack Cliff
  payment_id UUID REFERENCES payments(id),
  reformat_count INT NOT NULL DEFAULT 0 CHECK (reformat_count <= 1),
  r2_formatted_docx_key TEXT,
  r2_slides_pptx_key TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'paid', 'ready', 'failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 8. CAMPUS TICKETS & PASSES (1 CHECKOUT -> N SEPARATE SINGLE-USE QRS)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ticket_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organizer_user_id UUID NOT NULL REFERENCES users(id),
  organizer_name TEXT NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  image_url TEXT,
  event_date_label TEXT NOT NULL,
  venue TEXT NOT NULL,
  eli5_desc TEXT NOT NULL,
  rep_cut_kobo INT NOT NULL DEFAULT 10000,
  paystack_subaccount TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ticket_tiers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES ticket_events(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  price_kobo INT NOT NULL CHECK (price_kobo > 0),
  fee_kobo INT NOT NULL DEFAULT 20000,
  max_seats INT NOT NULL CHECK (max_seats > 0),
  seats_left INT NOT NULL CHECK (seats_left >= 0),
  qty_unit INT NOT NULL DEFAULT 1 CHECK (qty_unit > 0) -- e.g. 5 for Table of 5
);

CREATE TABLE IF NOT EXISTS ticket_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code TEXT UNIQUE NOT NULL,
  event_id UUID NOT NULL REFERENCES ticket_events(id),
  tier_id UUID NOT NULL REFERENCES ticket_tiers(id),
  buyer_user_id UUID NOT NULL REFERENCES users(id),
  qty INT NOT NULL CHECK (qty > 0),
  total_qrs INT NOT NULL CHECK (total_qrs > 0),
  forwarded_from_chat_id UUID REFERENCES chats(id),
  forwarded_by_rep_id UUID REFERENCES users(id),
  payment_id UUID NOT NULL REFERENCES payments(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES ticket_orders(id) ON DELETE CASCADE,
  event_id UUID NOT NULL REFERENCES ticket_events(id),
  ticket_code TEXT UNIQUE NOT NULL, -- e.g. TKT-4821-A
  index_label TEXT NOT NULL,
  scanned_at TIMESTAMPTZ,
  scanned_by UUID REFERENCES users(id)
);

-- ----------------------------------------------------------------------------
-- 9. HUSTLE: ERRANDS, DECLUTTER MARKET, ROOMMATE & LODGE MATCHER
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS errands (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  poster_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  route TEXT NOT NULL,
  tip_kobo INT NOT NULL CHECK (tip_kobo >= 20000),
  pay_mode TEXT NOT NULL CHECK (pay_mode IN ('whatsapp_first', 'pay_on_delivery')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'approved', 'completed', 'cancelled')),
  approved_runner_id UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS errand_offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  errand_id UUID NOT NULL REFERENCES errands(id) ON DELETE CASCADE,
  runner_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'declined', 'expired')),
  tip_paid BOOLEAN NOT NULL DEFAULT FALSE,
  tip_payment_id UUID REFERENCES payments(id),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '10 minutes'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS declutter_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  condition TEXT NOT NULL DEFAULT 'Neatly Used',
  image_url TEXT,
  price_kobo INT NOT NULL CHECK (price_kobo > 0),
  location TEXT NOT NULL,
  is_sold BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS roommate_listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lodge_title TEXT NOT NULL,
  budget_kobo INT NOT NULL CHECK (budget_kobo > 0),
  required_tags TEXT[] NOT NULL,
  optional_tags TEXT[] NOT NULL DEFAULT '{}',
  description TEXT NOT NULL DEFAULT '',
  photos JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_taken BOOLEAN NOT NULL DEFAULT FALSE,
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '30 days'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS roommate_unlocks (
  listing_id UUID NOT NULL REFERENCES roommate_listings(id) ON DELETE CASCADE,
  seeker_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  payment_id UUID NOT NULL REFERENCES payments(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (listing_id, seeker_user_id)
);

-- Chat Messages (defined after referenced tables)
CREATE TABLE IF NOT EXISTS chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_id UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('request', 'receipt', 'announcement', 'ticket_card', 'errand_offer')),
  sender_user_id UUID REFERENCES users(id),
  sender_name TEXT NOT NULL,
  sender_matric TEXT NOT NULL DEFAULT '',
  campaign_id UUID REFERENCES payment_campaigns(id),
  payment_id UUID REFERENCES payments(id),
  event_id UUID REFERENCES ticket_events(id),
  errand_offer_id UUID REFERENCES errand_offers(id),
  print_job_id UUID REFERENCES print_jobs(id),
  tutor_offer_id UUID REFERENCES tutor_offers(id),
  item_title TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  media_url TEXT,
  media_label TEXT,
  amount_kobo INT NOT NULL DEFAULT 0,
  fee_kobo INT NOT NULL DEFAULT 0,
  fee_label TEXT NOT NULL DEFAULT 'fee',
  pickup_code TEXT,
  reference TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_chat_messages_chat_time ON chat_messages (chat_id, created_at ASC);

CREATE TABLE IF NOT EXISTS message_reactions (
  message_id UUID NOT NULL REFERENCES chat_messages(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  emoji TEXT NOT NULL CHECK (emoji IN ('👍', '✅', '🔥', '🙏')),
  PRIMARY KEY (message_id, user_id)
);

-- ----------------------------------------------------------------------------
-- 10. ATOMIC POSTGRES RPCs (ZERO RACE CONDITIONS)
-- ----------------------------------------------------------------------------

-- A. Atomic Print Job Claim: Strictly 1 shop wins a multi-shop broadcast
CREATE OR REPLACE FUNCTION claim_print_job(p_job_id UUID, p_shop_id UUID)
RETURNS TABLE(claimed BOOLEAN, lock_expires_at TIMESTAMPTZ) AS $$
DECLARE
  v_expires TIMESTAMPTZ := NOW() + INTERVAL '5 minutes';
BEGIN
  UPDATE print_jobs
  SET accepted_shop_id = p_shop_id,
      lane = 'unpaid',
      lock_expires_at = v_expires
  WHERE id = p_job_id
    AND lane = 'incoming'
    AND accepted_shop_id IS NULL;

  IF FOUND THEN
    UPDATE print_job_targets SET status = CASE WHEN shop_id = p_shop_id THEN 'won' ELSE 'lost' END
    WHERE job_id = p_job_id;
    RETURN QUERY SELECT TRUE, v_expires;
  ELSE
    RETURN QUERY SELECT FALSE, NULL::TIMESTAMPTZ;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- B. Atomic Ticket Seat Decrement (Prevents overselling during FYB Dinner rush)
CREATE OR REPLACE FUNCTION decrement_ticket_seats(p_tier_id UUID, p_qty INT)
RETURNS BOOLEAN AS $$
BEGIN
  UPDATE ticket_tiers
  SET seats_left = seats_left - p_qty
  WHERE id = p_tier_id AND seats_left >= p_qty;
  RETURN FOUND;
END;
$$ LANGUAGE plpgsql;

-- C. Atomic Single-Use Event Ticket Door Scan (Blocks screenshot reuse)
CREATE OR REPLACE FUNCTION scan_event_ticket(p_event_id UUID, p_ticket_code TEXT, p_scanner_id UUID)
RETURNS TABLE(status TEXT, scanned_at TIMESTAMPTZ) AS $$
DECLARE
  v_prev TIMESTAMPTZ;
BEGIN
  SELECT t.scanned_at INTO v_prev
  FROM tickets t
  WHERE t.event_id = p_event_id AND UPPER(t.ticket_code) = UPPER(p_ticket_code)
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN QUERY SELECT 'INVALID'::TEXT, NULL::TIMESTAMPTZ;
    RETURN;
  END IF;

  IF v_prev IS NOT NULL THEN
    RETURN QUERY SELECT 'ALREADY_USED'::TEXT, v_prev;
    RETURN;
  END IF;

  UPDATE tickets
  SET scanned_at = NOW(), scanned_by = p_scanner_id
  WHERE event_id = p_event_id AND UPPER(ticket_code) = UPPER(p_ticket_code);

  RETURN QUERY SELECT 'ADMIT'::TEXT, NOW();
END;
$$ LANGUAGE plpgsql;

-- ----------------------------------------------------------------------------
-- 11. ROW-LEVEL SECURITY (RLS) — STRICT PRIVACY AT THE DATABASE LAYER
-- ----------------------------------------------------------------------------
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE roommate_unlocks ENABLE ROW LEVEL SECURITY;

-- Users can read their own full profile
CREATE POLICY users_self_read ON users FOR SELECT USING (auth.uid() = id);
-- Users can only read their own payments
CREATE POLICY payments_self_read ON payments FOR SELECT USING (auth.uid() = payer_user_id);
-- Users can only read tickets from their own orders
CREATE POLICY tickets_self_read ON tickets FOR SELECT USING (
  EXISTS (SELECT 1 FROM ticket_orders o WHERE o.id = tickets.order_id AND o.buyer_user_id = auth.uid())
);
-- Users can only see their own roommate unlocks
CREATE POLICY roommate_unlocks_self_read ON roommate_unlocks FOR SELECT USING (auth.uid() = seeker_user_id);

-- ----------------------------------------------------------------------------
-- 12. MODERATOR RBAC, IMMUTABLE PRINCIPAL ADMIN TRIGGER & AUTOMATION RULES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS admin_roles (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('principal_admin', 'delegated_admin', 'app_moderator')),
  assigned_apps TEXT[] NOT NULL DEFAULT '{}',
  can_grant_access BOOLEAN NOT NULL DEFAULT FALSE,
  granted_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admin_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id UUID NOT NULL REFERENCES users(id),
  action TEXT NOT NULL,
  target_id TEXT,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS automation_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  trigger_type TEXT NOT NULL,
  action_type TEXT NOT NULL,
  config JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- IMMUTABLE PRINCIPAL ADMIN GUARD: Nobody can delete or demote the Principal Admin!
CREATE OR REPLACE FUNCTION prevent_principal_admin_removal()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.role = 'principal_admin' THEN
    IF TG_OP = 'DELETE' OR NEW.role <> 'principal_admin' OR NEW.can_grant_access = FALSE THEN
      RAISE EXCEPTION 'IMMUTABLE_PRINCIPAL_ADMIN: Principal Admin cannot be removed or demoted.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_protect_principal_admin ON admin_roles;
CREATE TRIGGER trg_protect_principal_admin
BEFORE UPDATE OR DELETE ON admin_roles
FOR EACH ROW EXECUTE FUNCTION prevent_principal_admin_removal();

-- Course Rep accountability (vouched_by + session expiry) & Print Shop Soft vs Hard Pause
ALTER TABLE users ADD COLUMN IF NOT EXISTS vouched_by UUID REFERENCES users(id);
ALTER TABLE users ADD COLUMN IF NOT EXISTS admission_year INT;
ALTER TABLE chat_members ADD COLUMN IF NOT EXISTS rep_expires_at TIMESTAMPTZ;
ALTER TABLE print_shops ADD COLUMN IF NOT EXISTS pause_type TEXT DEFAULT 'none' CHECK (pause_type IN ('none', 'soft', 'hard'));

