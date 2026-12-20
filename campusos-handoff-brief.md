# CampusOS — Project Handoff Brief (For Antigravity / Next AI)

> **Context:** This brief summarizes all product, UX, scope, and technical decisions made during rapid UI prototyping. Pair this file with **`campus_os_v1.html`** (Iteration 4 prototype) to pick up immediately without losing momentum.

---

## 1. Core Vision & Monetization Philosophy

**CampusOS** is a lightweight, mobile-first PWA mega-app for Nigerian universities built around one rule: **sit in the middle of money that is already moving** via WhatsApp, bank transfers, and cash.

* **Zero-License Fintech Model:** Never build a custom in-app wallet or hold student funds. Use **Paystack Split Payments (Subaccounts)** so Course Reps, Print Shops, and Tutors receive money directly while the platform automatically skims a flat `transaction_charge` (₦100–₦200 convenience fee) or percentage cut.
* **Fee Optimization:** Paystack waives the ₦100 flat fee on local Nigerian transactions under ₦2,500 (charging only 1.5%), making micro-payments (₦500 Past Questions, ₦400 Print jobs, ₦1,500 Dues) high-margin.
* **Zero-Cost Messaging:** Use WhatsApp deep links (`https://wa.me/234...`) for off-app coordination instead of paying for SMS gateways or building a full real-time chat server.
* **Distribution Wedge:** Pitch Course Reps first (to eliminate 200+ WhatsApp transfer screenshots), forcing entire classes onto the app organically.

---

## 2. Locked v1 Scope (All 9 Mini-Apps Are IN)

The user explicitly overrode a 2-app MVP so **all 9 mini-apps are included in v1**, organized into **3 bottom-navigation tabs**:

### Tab 1: `Chats & Pay` (True WhatsApp-Style Chat List → Chat Thread)

1. **#1 Course-Rep Dues & Handout Collector**
   * **Zero-Signup Checkout:** Pay in 15 seconds with just Full Name + Matric No. + Phone (no password wall).
   * **Course Rep Pinned Tools** (inside the Level chat): `+ Mark Cash` (for offline/cash payers), `1-Click Export Excel (.csv)`, and `Copy WhatsApp Nudge`.
   * **Offline Watermarked PNG Receipt:** Instant gallery save for zero-network lecture halls.
2. **#6 Exam-Week Print-from-Bed Queue**
   * Upload PDF from hostel, pick campus print shop (e.g., De-Grace Print Shop), pay per page + ₦100 queue-skip fee, receive a live Pickup Code (`#482`) inside the shop's chat thread.

### Tab 2: `Academics`

3. **#3 Departmental Past Questions & Watermarked CBT**
   * **Searchable Course-Rep Picker (Replaces Referral Codes):** Autocomplete dropdown with rep photo/initials, full name, bold street nickname (e.g., *"Prof"*, *"Biggie"*), and alias metadata so 20% supports the student's rep. Auto-selects silently if opened via a rep's link.
   * **Viral Loop (Included in v1):** 1-tap **WhatsApp Status CBT Scorecard PNG** ("Flex Card") at the end of any test, reusing the receipt PNG canvas engine.
   * **Lightweight Anti-Piracy:** Interactive CBT only (no downloadable PDFs), diagonal repeating CSS watermark with buyer's Matric No. + Phone, 1-device active session lock, and disabled text-select/right-click/print.
4. **#11 Peer-Tutoring Group Splitter:** Book seats in small-group crash courses; receipt posts straight into the tutor's chat.
5. **#5 SIWES Logbook & Clearance Companion:** Bullet-points-to-formal daily logbook generator + interactive university clearance checklist.
6. **#2 Final Year Project (FYP) Formatter & Defense Slides:** Upload `.docx`, pick university template (IEEE/APA/Harvard), pay ₦2,500 to output formatted `.docx` + 10-slide `.pptx`.

### Tab 3: `Hustle`

7. **#7 Hostel-to-Hostel Micro-Errand Board:** Post quick gate/food/laundry errands with a ₦300–₦500 tip or claim runs via WhatsApp.
8. **#8 Move-Out & Declutter Marketplace:** Buy/sell mattresses, fans, gas cylinders directly from graduating students.
9. **#10 Roommate & Lodge-Split Matcher:** Compatibility tags + budget split; pay ₦1,500 to unlock verified WhatsApp contact.

---

## 3. Strictly Parked in v2 Backlog (Scope Guard)

**Keep these OUT of v1** unless the user explicitly says **"override"**:

* Hyper-local Campus Ads & Boosted/Pinned listings.
* Full real-time multi-user chat threads, typing indicators, and in-app replies.
* Darkened/blurred animated spotlight tutorials (circles/arrows).
* 5-second CGPA Calculator, Exam Countdown/Venue Alerts, Emergency Contacts, Completed-Jobs Counter.
* Native Android APK wrapping / OS-level `FLAG_SECURE` screenshot blocking.

---

## 4. User's UI/UX Psychology & Design Laws (CRITICAL)

Follow these rules strictly when refining Iteration 4 and building the production frontend:

1. **Stay in GOV.UK Style Permanently (+ Dark Mode Toggle):** Keep the blunt, high-contrast, plain-English **GOV.UK design language** permanently—do **not** revert to a flashy modern/glassmorphism skin. Add a clean **Light / Dark mode toggle** that preserves the exact same GOV.UK clarity and contrast.
2. **Jakob's Law on `Chats & Pay`:** Do **not** invent a custom bank-style card feed. Model it directly after **WhatsApp**:
   * **Screen 1:** Chat List (Level group, Dept group, Course Reps, Print Shops, anyone who created a payment link).
   * **Screen 2:** Actual Chat Thread with left/right bubbles.
3. **Immutable Payment Messages:** Transactions act like un-deletable chat messages.
   * **Default to Person Name** (who sent/paid), with a toggle to switch to Item Name.
   * **No redundant labels:** Never write *"Locked / Permanent record"*—users already assume payment records can't be deleted.
   * **1-Tap Emoji Reactions:** Course Reps receive payments as messages and can tap `👍`, `✅`, `🔥`, or `🙏` to acknowledge.
4. **No Confusing Global Role Switcher:** Never put a "Student View / Rep View" toggle in the app header. Course Rep tools live naturally as a pinned/collapsible bar inside their Level/Dept chat.
5. **Mini-Apps Must Feel Like Real Mini-Apps:** Not flat sub-tabs. Every mini-app opens with a clear **Hero + plain-English explanation + collapsible `How this works` guide** so nothing feels confusing.
6. **Big Text, Expressive Clarity & Scroll-First Discoverability:** Keep typography bold and readable, make transitions/confirmations obvious so users always know where things went, and let users scroll naturally to find what they need.

---

## 5. Working Agreement & Next Steps for Antigravity

* **UI-First, Zero-Backend Loop:** Fix the remaining minor reasoning/UX errors in **`campus_os_v1.html`** while still hardcoded, and add the **Dark Mode toggle** while keeping the GOV.UK aesthetic intact.
* **Active Scope Guard:** Warn the user immediately if they try to add non-essential features, and park them in the v2 Backlog unless they say **"override"**.
* **Backend Wiring (Final Phase):** Lightweight PWA (React + Vite + Tailwind), Node.js/NestJS + PostgreSQL (6 core tables: `users`, `dues_campaigns`, `academic_resources`, `print_orders`, `campus_listings`, `transactions`), Paystack Split Subaccounts, and `wa.me` deep links.
* **Companion Strategy Docs:** See [current-direction.md](./current-direction.md) (Iteration 8+ scope overrides, 10th mini-app Weekly Class Notes, Red-Teaming Protocol, Role Views Plan, and v2 Financial Backbone Roadmap) and [monetization-and-ideas.md](./monetization-and-ideas.md) (Campus Parties & Events QR Ticketing, 1-Hr Student Guide Red-Team, and 10 high-margin money-moving campus ideas).