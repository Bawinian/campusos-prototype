# CampusOS — Current Product & Growth Direction

> **Living Direction Doc:** Pairs with [campusos-handoff-brief.md](./campusos-handoff-brief.md) and the live Iteration 5 prototype (`index.html`). Captures our locked v1 scope, active scope guard, off-app marketing channels, and viral growth loops so every session stays aligned.

---

## 1. Core Thesis (Never Drift From This)

**CampusOS sits in the middle of money that is already moving on Nigerian campuses** (dues, handouts, exam-week printing, past questions, peer tutoring, hostel errands, move-out declutter, and lodge splits).

* **Zero-License Fintech:** Never hold student funds or build an in-app wallet. Use **Paystack Split Payments (Subaccounts)** with transparent platform convenience fees.
* **Zero-Cost Off-App Messaging:** Use `https://wa.me/234...` deep links instead of building a real-time chat server or paying for SMS.
* **Permanent Aesthetic:** High-contrast, plain-English **GOV.UK Clarity** design language + **Light / Dark Mode** toggle, paired with **WhatsApp-familiar `Chats & Pay`** (Jakob's Law).

---

## 2. Locked v1 Scope & Active Scope Guard

All **9 mini-apps** across 3 bottom-navigation tabs are locked in v1:
1. **Chats & Pay:** Course-Rep Dues & Handout Collector, Print-from-Bed Queue
2. **Academics:** Past Questions & Watermarked CBT, Peer-Tutoring Group Splitter, SIWES Logbook & Clearance, FYP Formatter & Defense Slides
3. **Hustle:** Hostel Micro-Errands, Move-Out Declutter Market, Roommate & Lodge Matcher

### Strictly Out of v1 (Park in v2+ Unless Explicitly Overridden)
* In-app campus news feeds, discussion forums, or anonymous messaging subsystems (handled off-app via WhatsApp Channel + NGL instead).
* Real-time multi-user chat threads, typing indicators, or video tours.
* Holding rent in escrow, legal e-signatures, or dispute arbitration.
* Hyper-local ads, boosted listings, spotlight tutorials, CGPA calculators, or native Android APK wrapping.

---

## 3. Off-App Distribution & Retention Engine (Zero Scope Creep)

Instead of bloating the app with social features, run a **CampusOS [University] WhatsApp Channel** as the high-frequency retention wrapper around the app:

* **Campus Utility & Gist:** Exam timetables, venue updates, and fun **NGL anonymous Q&A** sessions (zero code, zero in-app moderation burden). Every utility post ends with a 1-tap deep link back into a v1 mini-app.
* **Receipt Lottery ("Cashback Fridays"):** Every Friday, pick 2–3 verified CampusOS receipt references (`COS-DUE-XXXX`, `COS-PRT-XXXX`, `COS-CBT-XXXX`) to win ₦2,000–₦5,000 cashback/data—funded from a slice of convenience fees. Gives students a selfish reason to insist on paying via CampusOS over raw bank transfers.
* **Exam-Week "Flex Card" Data Bounties:** Reward the first 10–20 students who post their 80%+ CBT Scorecard PNG on WhatsApp Status with 1GB data—turning student statuses into campus billboards right before exams.
* **Print-from-Bed Queue-Skip Loss Leader:** Subsidize the first 5 pages free for the first 50 exam-week students at a partner print shop to lock in repeat print habits.
* **Department vs. Department "Fastest to 100%" Challenge:** Use Course Rep collection counters (`190/240 paid`) to spark friendly class competition on the WhatsApp Channel.
* **Rainy-Day Errand Subsidy & 500L Declutter Seeding:** Subsidize runner tips on heavy-rain days and seed graduating students' real items first.

---

## 4. The "Pay Stub & Credit Alert" Viral Flywheel (The OPay Effect)

Money-received graphics and payout slips stop thumbs instantly on Nigerian WhatsApp Status and group chats. Reuse the existing **PNG Canvas Engine** to turn transactions into social proof:

1. **Earner "Credit Alert" PNGs:** 1-tap payout slips for **Peer Tutors** (`₦12,000 RECEIVED • 10 seats booked`) and **Course Reps** (`₦4,800 Bonus Earned from Past Questions`) built for WhatsApp Status sharing.
2. **Course Rep "Class Settlement Stub" PNG:** 1-tap milestone graphic (`300L Aerospace • 200/240 Paid • ₦300,000 Settled • 0 Fake Alerts`) that Reps share in Faculty/SUG Rep groups to recruit other Reps organically.
3. **Visual Lottery Payout Proof:** Post real (privacy-masked) credit-alert proof for every Friday Receipt Lottery winner on the WhatsApp Channel to kill scam skepticism.
4. **Receipt Footer Billboard:** Stamp every student's Offline PNG Receipt with: `Paid in 15s on CampusOS.ng • Ref #COS-XXXX — Entered in Friday ₦5k Cashback`.
5. **Sunday Night "Campus Money Report":** One weekly channel graphic showing total dues settled, tutor earnings paid out, and cashback won—paired alongside fun NGL content.

---

## 5. Locked Roommate & Lodge Matcher (#10) Design

* **Instant WhatsApp Unlock — ₦100:** Low enough for zero student hesitation, smooth on Nigerian bank/OPay transfers, and still filters casual spam. **No owner-approval queue** (avoids ghosting, timeouts, and escrow/refund scope creep).
* **Rich, Scannable Listings (No Contract Picker on Forms):**
  * **Gender filter** (`All`, `Male only`, `Female only`) + `Verified Student` badge + `Posted X days ago` freshness stamp + `Mark as Taken` / 30-day auto-expiry + manual `"Taken-Room Swap"` support guarantee.
  * **Up to 4 compressed photos** (Room Owner + Room + Bathroom/Kitchen + Compound/Surroundings) + **Campus Survival tags** (`Power`, `Water`, `Distance to gate`) + 2-line house description. Everything else happens on WhatsApp.
* **3 Free Printable Roommate Agreement Templates (Zero Backend):**
  * Placed in a collapsible safety banner at the top of Roommate Matcher *and* right after unlocking a WhatsApp contact.
  * 1-tap downloadable single-page A4 PNG (easy to print for ₦50 at a campus print shop) stamped with a **type-coded Reference ID** to prevent tampering:
    * `COS-RM-TRIAL-XXXX` — Refundable Trial Period
    * `COS-RM-NOTICE-XXXX` — Quick-Notice Refundable
    * `COS-RM-FIXED-XXXX` — Non-Refundable Fixed Split

---

## 6. Zero-Scope-Creep Guardrails Across All Mini-Apps

* **Zero-Signup Restore:** `Already paid? Restore with Matric + Phone` lookup so students never lose unlocked Past Questions or receipts if they clear browser cache.
* **Duplicate-Payment Prevention:** Confirm Matric No. clearly before Paystack opens and block duplicate `(campaign_id, matric_no)` payments on the backend.
* **Print-from-Bed:** Show `Open / Closed` shop hours on the modal + `WhatsApp Shop` button on pickup receipts.
* **Peer Tutoring:** Include a 1-tap `Message Tutor on WhatsApp` link on booked seats for last-minute venue changes.
* **Hostel Micro-Errands:** Explicit `Buyer sends item money on WhatsApp first` vs `Pay runner on delivery` badge to prevent cash-upfront cancellations.
* **Move-Out Declutter Market:** Blunt top safety banner (`Inspect in person on campus before paying. Never transfer first.`), freshness timestamps, and `Mark as Sold`.
* **FYP Formatter:** Clear Before/After formatting preview + 1 free re-format on the same Paystack reference.
* **Hostel Errands Approvals in `Chats & Pay`:** Runner acceptances arrive in `Hostel Errands` with Name + X blue tick, Matric No., Level, and Phone for `Approve & WhatsApp` / `Decline (Re-open)` (expires in 10 mins if ignored).
* **Visual Identity:** Bespoke Nano Banana square mini-app icons (`assets/icons/*.png`), X-style blue ticks (`#1d9bf0`) for verified students, and preapproved required + optional `#Hashtags` on Roommate Matcher.
* **Iteration 8 Scope Override (10th Mini-App & Core Upgrades):**
  * **#12 Weekly Class Notes (Standalone in Academics):** Rep-curated weekly scanned notes behind the watermarked reader, priced at **₦100 This Week** (instant Friday motivation for Reps/Scholars) or **₦600 Full Semester Pass**, with **40% Class Scholar / 20% Course Rep / 40% CampusOS** split and **pre-generated AI Memorable Mnemonic Cards** (1-tap WhatsApp Status PNGs, zero live chatbot token drain).
  * **Standalone Print-from-Bed Broadcast (Client + Manager Spec):**
    * *Client side:* Auto-counted PDF pages + `Copies / Duplex / Spiral Bind` + ping multiple open print shops (`Ping First, Pay the Winner` so funds go straight to the accepting shop's Paystack Subaccount with zero escrow).
    * *Manager side (1-page bookmarked Chrome Queue):* Strictly separated into 4 stages so unpaid PDFs are never printed and paid PDFs are never printed twice:
      1. **`Incoming Pings`** (`[Accept Job]` — first shop wins).
      2. **`Waiting for Payment`** (Amber warning: `DO NOT PRINT YET` — auto-expires after 10 mins if student doesn't pay).
      3. **`PAID — Print Now!`** (Green verified Paystack orders only: `[Open PDF (Ctrl+P)]` + `[Mark Ready + WhatsApp]`).
      4. **`Ready for Pickup`** (`[Handed Over ✓]` upon showing Pickup Code or Receipt QR), plus a top-bar **`SHOP OPEN / PAUSE ORDERS`** switch for NEPA/generator outages.
  * **Peer Tutoring (#11) — On-Demand Tutor Requests (Vetoed 11th App):** Kept inside Peer Tutoring via `+ Request a Tutor for Any Course` (`1-on-1` or `Open to Split`). Verified tutors send offers into `Chats & Pay`; student pays a **₦200 Booking Lock** via Paystack to confirm the slot & unlock WhatsApp (zero bypass loss, zero escrow, zero ghosting risk on ₦3k–₦5k), with optional full Paystack payment on delivery for Receipt Lottery entry.
  * **Course Rep Handout QR Scanner:** Offline-cached QR verification on PNG receipts (`VALID ✓` vs `DUPLICATE ALERT — ALREADY COLLECTED`) + `Collected` column in Excel CSV export.

---

## 7. First-Principles Red-Teaming Protocol (Working Style)

Whenever we discuss, design, or audit a feature in CampusOS:
1. **Ask the uncomfortable questions out loud** from *both* sides of the transaction (e.g., Student vs. Print Shop Manager, Student vs. Course Rep, Room Seeker vs. Room Owner) — even if the answer seems obvious — and answer them clearly for the user's benefit.
2. **Red-team human psychology & motivation:** Pressure-test *why* each person will actually show up consistently (instant vs. delayed rewards, checkout fatigue, social status/flexing, fear of embarrassment, laziness/friction, habit frequency). Never assume users will do tedious work out of goodwill.
3. **Test against Nigerian campus realities:** Weak 3G/MTN data, NEPA/generator outages, cash-upfront friction, WhatsApp forwarding/piracy, fake alerts, agents/trolls, and zero-signup cache clears.
4. **Separate real catches from nitpicks:** Explicitly flag whether a detail is a critical UX/semantic/trust flaw or a minor polish item.
5. **Enforce the Active Scope Guard:** Always state what stays **IN v1** (lean, zero-escrow, WhatsApp-assisted) vs. what gets **PARKED in v2+** (heavy backend, real-time chat, legal arbitration, moderation queues).

---

## 8. v2 Financial Backbone Roadmap (Strictly Parked Out of v1)

* **v1 (Launch Fast — Zero License Risk):** Stick to **Paystack Split Subaccounts** (1.5% only under ₦2,500 = ₦1.50 on ₦100, ₦7.50 on ₦500). Prove campus traction first.
* **v2 Phase A (Lower Fees & Zero Checkout Friction):** Add/migrate to **Monnify (Moniepoint)** or **Squad (GTCO)** for lower bank-transfer costs and Dedicated Virtual Accounts (DVAs), plus optional non-withdrawable **CampusOS Coins** (10% bonus top-up + Friday Receipt Lottery rewards) for 1-tap digital unlocks (Notes, Past Questions, Roommates).
* **v2 Phase B (Regulated Escrow):** Partner with a **CBN-licensed Nigerian BaaS provider** (Anchor / Monnify / Bloc) to legally power Naira wallets and Escrow for Errands, Declutter, and Print-from-Bed without needing an in-house CBN license.

---

## 9. Role & Manager Views Plan (No Bloated Separate Dashboards in v1)

Only **one** role genuinely needs a separate screen in v1; the other three live naturally inside the exact same student app (respecting Brief Law #4 — *No Global Role Switcher*):

1. **Print Shop Manager (CRITICAL — Needs a Separate 1-Page Chrome Queue URL):**
   * Desktop-first bookmarked web page with 4 strict lanes: `Incoming Pings` → `Waiting for Payment (DO NOT PRINT YET)` → `PAID — Print Now! (Ctrl+P)` → `Ready for Pickup (Handed Over ✓)` + top-bar `SHOP OPEN / PAUSE ORDERS` toggle.
2. **Course Rep (Already Solved Inside `Chats & Pay`):**
   * No separate dashboard needed! Pinned collapsible **`Course Rep tools`** bar inside their Level chat handles `+ Mark Cash`, `Scan Handout QR` (offline cache), `Export Excel (.csv)`, `Copy Nudge`, and `+ Post payment link`. For Weekly Class Notes, add a simple `+ Upload Week X Notes (PDF)` button inside the same bar when backend is wired.
3. **Peer Tutor (Lightweight — Lives Inside `Peer Tutoring` + `Chats & Pay`):**
   * Verified tutors see two extra buttons in the normal app: `+ Host a Group Crash Course` and a `Student Tutor Requests` feed where they tap `Send Offer (Time, Venue, Price)` — which posts directly into the student's `Chats & Pay` thread.
4. **Errand Runner (Zero Separate View Needed!):**
   * Any verified student is already a runner on the exact same `Hostel Micro-Errands` board (`Offer to run this errand`). Once the poster approves them in `Chats & Pay`, everything happens on WhatsApp.

---

## 10. High-Margin Monetization Extensions (See [monetization-and-ideas.md](./monetization-and-ideas.md))

* **Modular Ticket System (`Campus Tickets & Passes` — Standalone Mini-App under Hustle):**
  * **Vetted Organizers Only (v1 Anti-Scam Rule):** Only approved SUG/FYB/Dept Excos or verified promoters with Paystack Split Subaccounts can publish paid events (FYB Dinners, Campus Parties, Holiday Buses, Dept Merch).
  * **Create Once, Forward Everywhere:** Any Course Rep or student can tap **`Forward to Class Chat`** to drop a live interactive Ticket Card into `Chats & Pay` (e.g., `300L Engineering`) with `Forwarded by [Rep]`, live synced seats remaining across all chats, optional ₦100–₦150 Rep referral bonus, and plain-English ELI5 text (`"This buys 1–5 separate single-use QR tickets..."`).
  * **Multi-Ticket Verdict (`1 Checkout → N Separate Single-Use QR Tickets`):** Reject strict 1-to-1 (loses dates/squads/VIP tables) and reject 1 shared QR for N people (gate arrival disaster). Buying Qty 2–5 or a Table of 5 charges once via Paystack and issues `TKT-XXXX-A`, `TKT-XXXX-B`, etc., each with its own single-use QR, `Save Ticket PNG`, and 1-tap `Send to Friend on WhatsApp`.
  * **Organizer / Bouncer Door Plan:** Same offline-cached QR scanner architecture as Handout QR — first scan admits + marks used; duplicate screenshots flash red (`ALREADY USED at 7:42 PM`). Park seat maps, ticket resale, and promo codes for v2.
* **1-Hr Student Guide & Out-of-State Lodge Video Inspection:** Run seasonally inside **Errands (#7)** / **Roommates (#10)** using a **₦200 Booking Lock** + same-gender safety filter (no printed contract needed).
* **Top Zero-Code v1 Revenue Multipliers:** Shared Holiday Bus Pools (+ QR Boarding Pass), SIWES Technical Report Formatting (reusing FYP Formatter), Exam-Week ₦999 Survival Bundles, and WhatsApp Channel vendor shoutouts (keeps the app ad-free).

---

## 11. Friction-Log Rules (`Chats & Pay` Group Clarity + Search Bars)

* **5 Visually Distinct Message Species in `Chats & Pay`:**
  1. **Payment Request (`kind: 'request'`):** Full-width GOV.UK Action Card (thick blue/green left stripe, `PAYMENT REQUEST • MANDATORY / OPTIONAL`, progress bar `190/240 paid`, `View paid list` for all students, `Pay my share` even for the Rep who created it, and `Not for me (Hide)` on optional requests).
  2. **Classmate Payment Confirmation (`kind: 'receipt'`, `direction: 'in'`):** Slim, compact muted confirmation strip for social proof ONLY — **strict privacy: NO QR code, NO full ref, NO Download PNG** for other students (prevents handout theft!). Reps see `Verify (Rep)` to mark handouts collected.
  3. **Your Own Receipt (`kind: 'receipt'`, `direction: 'out'`):** Full green outgoing card with private QR code & `Save PNG offline`.
  4. **Course Rep Official Announcements (`kind: 'announcement'`):** Only Course Reps & Asst. Reps can post text + optional photo/timetable/flyer media so class chats stay noise-free while allowing urgent venue/deadline updates.
  5. **Forwarded Modular Ticket Card (`kind: 'ticket_card'`):** Purple-accented live card synced to `Campus Tickets & Passes`.
* **Per-Campaign Table, Cash & Excel Isolation:** Every Payment Request has its own `campaignId`. `View Paid Table` (searchable in-app for all students), `+ Mark Cash`, `Scan Handout QR`, and `Export Excel (.csv)` strictly filter by the chosen `campaignId` so Dept Dues and Handouts NEVER mix.
* **Audience Targeting on Payment Requests:** Creators pick `Everyone in group (Mandatory)`, `Optional / Only if needed` (dismissible), or `Selected students only`.
* **Never Bury an Unpaid Bill:** Sticky top `📌 N unpaid payment request(s) • Jump to bill ↓` strip + floating WhatsApp-style yellow `₦ N ↓` jump button that smoothly scrolls to the next unpaid request and highlights it.
* **Focus-Preserving Search Bars:** Added to all list-driven screens (`Chats & Pay`, `Weekly Class Notes`, `Past Questions`, `Peer Tutoring`, `Campus Tickets`, `Hostel Errands`, `Declutter Market`, `Roommate Matcher`) updating only inner list containers so mobile keyboards never lose focus; intentionally omitted on single-form flows (`Print from Bed`, `SIWES`, `FYP Formatter`).

---

## 12. Backend Stack, Auth, Email Notifications & Custom Domain Roadmap

* **Architecture:** **Modular Monolith** (1 repo, 1 API, 1 Postgres DB, 1 R2 bucket, 11 clean module folders — zero microservice overhead).
* **Locked-In ₦0/Month Stack:**
  1. **Cloudflare (Free — Card already active):** **Pages** (`*.pages.dev` frontend) + **R2** (10 GB free, ₦0 egress for lodge/declutter/event photos & PDFs) + **Workers** (100k req/day free API & Paystack webhooks, 0ms cold start).
  2. **Supabase (Free):** **PostgreSQL** (ACID ledger, tickets, campaigns, print jobs) + **Realtime WebSockets** (`Chats & Pay` + `Print Shop Queue`) + **Auth** (Google Sign-In + Email OTP) + Row-Level Security.
  3. **Paystack (Free):** Split Subaccounts + HMAC-SHA512 verified Webhooks (`charge.success` is sole source of truth, idempotent on `paystack_reference`).
  4. **Email Notifications & OTPs (Zero Features Cut, Zero Domain Required Now):**
     * **Brevo (formerly Sendinblue) — 300 emails/day free** (works with a plain Gmail sender address, no custom domain needed, plugs straight into Supabase Custom SMTP + Worker notification emails for receipts, tickets, and print-ready alerts).
     * *Fallback:* **EmailJS** (200/mo free) or **Gmail App Password SMTP** (500/day free).
* **2-Tier Progressive Auth (No School Portal Iframe/Passwords):**
  * **Tier 1 (15s):** Google Sign-In or Email 6-Digit OTP + Unique Matric No. (or 100L JAMB Reg No.) + Level/Dept + WhatsApp. Unlocks paying dues, tickets, print, notes, and PQ immediately.
  * **Tier 2 (Blue Tick):** Course Rep 1-Tap Vouch, strictly validated `.edu.ng` email, or Student ID / Course Form photo (auto-deleted immediately after match). Required to post lodges, errands, declutter, or tutor.
* **Future Custom Domain Upgrade (Parked Until Post-Launch Revenue):**
  * Buy `campusos.ng` (or `.com.ng`) later → connect to **Cloudflare Pages** (frontend) + **Resend / Brevo** (upgrade sender to `noreply@campusos.ng` for higher inbox deliverability and branded receipts).


