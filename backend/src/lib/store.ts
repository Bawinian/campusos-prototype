import type { PaymentRecord, User } from '../types';

export interface VerificationRequest {
  id: string;
  userId: string;
  method: 'rep_vouch' | 'edu_email' | 'id_photo';
  targetRepId?: string;
  eduEmail?: string;
  r2TempPhotoKey?: string | null;
  status: 'pending' | 'approved' | 'rejected';
  resolvedBy?: string;
  createdAt: string;
  resolvedAt?: string;
}

export interface Chat {
  id: string;
  type: 'group' | 'direct' | 'print_shop' | 'errands';
  name: string;
  subtitle: string;
  lastActivityAt: string;
}

export interface ChatMember {
  chatId: string;
  userId: string;
  role: 'member' | 'rep' | 'asst_rep' | 'shop_operator' | 'tutor';
}

export interface PaymentCampaign {
  id: string;
  chatId: string;
  createdBy: string;
  title: string;
  note: string;
  unitAmountKobo: number;
  feeKobo: number;
  audience: 'mandatory' | 'optional' | 'selected';
  audienceLabel: string;
  totalStudents: number;
  paidCount: number;
  paySlug: string;
}

export interface CampaignPayment {
  id: string;
  campaignId: string;
  paymentId: string;
  studentUserId: string | null;
  studentName: string;
  studentMatric: string;
  method: 'paystack' | 'cash';
  reference: string;
  collectedAt: string | null;
  collectedBy: string | null;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  chatId: string;
  kind: 'request' | 'receipt' | 'announcement' | 'ticket_card' | 'errand_offer';
  senderUserId: string | null;
  senderName: string;
  senderMatric: string;
  campaignId?: string | null;
  paymentId?: string | null;
  eventId?: string | null;
  errandOfferId?: string | null;
  printJobId?: string | null;
  tutorOfferId?: string | null;
  itemTitle: string;
  note: string;
  mediaUrl?: string | null;
  amountKobo: number;
  feeKobo: number;
  pickupCode?: string | null;
  reference?: string | null;
  createdAt: string;
}

export interface ClassNote {
  id: string;
  courseCode: string;
  weekLabel: string;
  title: string;
  scholarLabel: string;
  repLabel: string;
  weekPriceKobo: number;
  semesterPriceKobo: number;
  summaryPages: Array<{ heading: string; body: string }>;
  mnemonics: Array<{ title: string; hook: string; explain: string }>;
}

export interface PrintShop {
  id: string;
  name: string;
  location: string;
  operatorUserId: string;
  chatId: string;
  isOpen: boolean;
  pausedReason: string | null;
  bwRateKobo: number;
  colorRateKobo: number;
}

export interface PrintJob {
  id: string;
  studentUserId: string;
  studentName: string;
  studentMatric: string;
  studentPhone: string;
  fileName: string;
  r2PdfKey: string;
  pages: number;
  copies: number;
  isColor: boolean;
  isDuplex: boolean;
  isSpiral: boolean;
  shopAmountKobo: number;
  queueFeeKobo: number;
  lane: 'incoming' | 'unpaid' | 'paid' | 'ready' | 'done' | 'expired';
  targetShopIds: string[];
  declinedShopIds: string[];
  acceptedShopId: string | null;
  lockExpiresAt: number | null;
  pickupCode: string | null;
  printSent: boolean;
  handedOverAt: string | null;
  createdAt: string;
}

export interface TicketEvent {
  id: string;
  organizerUserId: string;
  organizerName: string;
  title: string;
  category: string;
  eventDateLabel: string;
  venue: string;
  eli5Desc: string;
  repCutKobo: number;
  tiers: Array<{
    id: string;
    name: string;
    priceKobo: number;
    feeKobo: number;
    maxSeats: number;
    seatsLeft: number;
    qtyUnit: number;
  }>;
}

export interface TicketOrder {
  id: string;
  orderCode: string;
  eventId: string;
  tierId: string;
  buyerUserId: string;
  qty: number;
  totalQrs: number;
  forwardedByRepId: string | null;
  paymentId: string;
}

export interface IssuedTicket {
  id: string;
  orderId: string;
  eventId: string;
  ticketCode: string;
  indexLabel: string;
  scannedAt: string | null;
  scannedBy: string | null;
}

export interface RoommateListing {
  id: string;
  ownerUserId: string;
  ownerName: string;
  ownerPhone: string;
  lodgeTitle: string;
  budgetKobo: number;
  requiredTags: string[];
  optionalTags: string[];
  description: string;
  isTaken: boolean;
}

export interface Errand {
  id: string;
  posterUserId: string;
  title: string;
  route: string;
  tipKobo: number;
  payMode: 'whatsapp_first' | 'pay_on_delivery';
  status: 'open' | 'approved' | 'completed' | 'cancelled';
  approvedRunnerId: string | null;
}

export interface DeclutterItem {
  id: string;
  sellerUserId: string;
  title: string;
  condition: string;
  priceKobo: number;
  location: string;
  isSold: boolean;
}

export interface CampusStore {
  users: Map<string, User>;
  otps: Map<string, { code: string; expiresAt: number }>;
  verifications: Map<string, VerificationRequest>;
  payments: Map<string, PaymentRecord>;
  chats: Map<string, Chat>;
  chatMembers: ChatMember[];
  campaigns: Map<string, PaymentCampaign>;
  campaignDismissals: Set<string>; // `${campaignId}:${userId}`
  campaignPayments: CampaignPayment[];
  chatMessages: ChatMessage[];
  reactions: Map<string, string>; // `${msgId}:${userId}` -> emoji
  notes: Map<string, ClassNote>;
  noteUnlocks: Set<string>; // `${userId}:${noteId}:${tier}`
  printShops: Map<string, PrintShop>;
  printJobs: Map<string, PrintJob>;
  pqCourses: Map<string, { id: string; code: string; title: string; priceKobo: number; questions: Array<{ q: string; options: string[]; answer: number; exp: string }> }>;
  pqUnlocks: Set<string>; // `${userId}:${courseId}`
  tutorClasses: Map<string, { id: string; tutorUserId: string; courseCode: string; title: string; priceKobo: number; feeKobo: number; seatsLeft: number; maxSeats: number }>;
  tutorBookings: Set<string>; // `${classId}:${userId}`
  tutorRequests: Map<string, { id: string; studentUserId: string; courseCode: string; topic: string; budgetKobo: number; format: string; status: string }>;
  fypJobs: Map<string, { id: string; userId: string; template: string; fileName: string; amountKobo: number; reformatCount: number; status: 'draft' | 'paid' | 'ready' }>;
  ticketEvents: Map<string, TicketEvent>;
  ticketOrders: Map<string, TicketOrder>;
  tickets: Map<string, IssuedTicket>;
  errands: Map<string, Errand>;
  declutter: Map<string, DeclutterItem>;
  roommates: Map<string, RoommateListing>;
  roommateUnlocks: Set<string>; // `${listingId}:${userId}`
  deletedR2Keys: string[];
  nextPickupSeq: number;
}

export function createSeededStore(): CampusStore {
  const s: CampusStore = {
    users: new Map(),
    otps: new Map(),
    verifications: new Map(),
    payments: new Map(),
    chats: new Map(),
    chatMembers: [],
    campaigns: new Map(),
    campaignDismissals: new Set(),
    campaignPayments: [],
    chatMessages: [],
    reactions: new Map(),
    notes: new Map(),
    noteUnlocks: new Set(),
    printShops: new Map(),
    printJobs: new Map(),
    pqCourses: new Map(),
    pqUnlocks: new Set(),
    tutorClasses: new Map(),
    tutorBookings: new Set(),
    tutorRequests: new Map(),
    fypJobs: new Map(),
    ticketEvents: new Map(),
    ticketOrders: new Map(),
    tickets: new Map(),
    errands: new Map(),
    declutter: new Map(),
    roommates: new Map(),
    roommateUnlocks: new Set(),
    deletedR2Keys: [],
    nextPickupSeq: 520,
  };

  // Seed Users
  const users: User[] = [
    {
      id: 'user-tunde',
      email: 'tunde.balogun@gmail.com',
      fullName: 'Tunde Balogun',
      idType: 'matric',
      matricNo: 'AFIT/2023/0419',
      matricEditCount: 0,
      level: '300L',
      dept: 'Aerospace Engineering',
      whatsappPhone: '0803-555-0192',
      verifiedTier2: true,
      verifiedVia: 'Course Rep Vouch',
    },
    {
      id: 'user-chidi',
      email: 'chidi.prof@afit.edu.ng',
      fullName: 'Chidi Okafor',
      idType: 'matric',
      matricNo: 'AFIT/2023/0012',
      matricEditCount: 0,
      level: '300L',
      dept: 'Aerospace Engineering',
      whatsappPhone: '0809-111-2233',
      verifiedTier2: true,
      verifiedVia: 'School .edu.ng Email',
      paystackSubaccountCode: 'ACCT_rep_chidi',
    },
    {
      id: 'user-zainab',
      email: 'zainab@gmail.com',
      fullName: 'Zainab Abdullahi',
      idType: 'matric',
      matricNo: 'AFIT/2023/0145',
      matricEditCount: 0,
      level: '300L',
      dept: 'Aerospace Engineering',
      whatsappPhone: '0807-222-3344',
      verifiedTier2: false,
      verifiedVia: null,
    },
    {
      id: 'user-shop1',
      email: 'degrace@gmail.com',
      fullName: 'De-Grace Operator',
      idType: 'matric',
      matricNo: 'SHOP/DEGRACE/01',
      matricEditCount: 0,
      level: '500L',
      dept: 'Campus Vendor',
      whatsappPhone: '0803-999-1111',
      verifiedTier2: true,
      verifiedVia: 'Admin Vetted Vendor',
    },
    {
      id: 'user-shop2',
      email: 'blessed@gmail.com',
      fullName: 'Blessed Operator',
      idType: 'matric',
      matricNo: 'SHOP/BLESSED/02',
      matricEditCount: 0,
      level: '500L',
      dept: 'Campus Vendor',
      whatsappPhone: '0803-999-2222',
      verifiedTier2: true,
      verifiedVia: 'Admin Vetted Vendor',
    },
  ];
  users.forEach((u) => s.users.set(u.id, u));

  // Seed Chat + Members + Campaign + Classmate Receipt
  s.chats.set('chat-300l', {
    id: 'chat-300l',
    type: 'group',
    name: '300L Engineering (Level)',
    subtitle: 'Class-wide bills • 240 students',
    lastActivityAt: new Date().toISOString(),
  });
  s.chatMembers.push(
    { chatId: 'chat-300l', userId: 'user-chidi', role: 'rep' },
    { chatId: 'chat-300l', userId: 'user-tunde', role: 'asst_rep' },
    { chatId: 'chat-300l', userId: 'user-zainab', role: 'member' }
  );

  s.campaigns.set('camp-300l-dues', {
    id: 'camp-300l-dues',
    chatId: 'chat-300l',
    createdBy: 'user-chidi',
    title: '300L Departmental Dues',
    note: 'Deadline Friday 4:00 PM',
    unitAmountKobo: 150000,
    feeKobo: 10000,
    audience: 'mandatory',
    audienceLabel: 'Everyone in 300L (Mandatory)',
    totalStudents: 240,
    paidCount: 1,
    paySlug: 'eng300-dues',
  });

  s.campaignPayments.push({
    id: 'cp-zainab',
    campaignId: 'camp-300l-dues',
    paymentId: 'pay-zainab-1',
    studentUserId: 'user-zainab',
    studentName: 'Zainab Abdullahi',
    studentMatric: 'AFIT/2023/0145',
    method: 'paystack',
    reference: 'COS-DUE-8824',
    collectedAt: null,
    collectedBy: null,
    createdAt: new Date().toISOString(),
  });

  s.chatMessages.push({
    id: 'msg-zainab-rec',
    chatId: 'chat-300l',
    kind: 'receipt',
    senderUserId: 'user-zainab',
    senderName: 'Zainab Abdullahi',
    senderMatric: 'AFIT/2023/0145',
    campaignId: 'camp-300l-dues',
    paymentId: 'pay-zainab-1',
    itemTitle: '300L Departmental Dues',
    note: 'Paid via Paystack',
    amountKobo: 150000,
    feeKobo: 10000,
    reference: 'COS-DUE-8824',
    createdAt: new Date().toISOString(),
  });

  // Seed Print Shops
  s.printShops.set('shop-degrace', {
    id: 'shop-degrace',
    name: 'De-Grace Print Shop (Gate 2)',
    location: 'Gate 2',
    operatorUserId: 'user-shop1',
    chatId: 'chat-300l',
    isOpen: true,
    pausedReason: null,
    bwRateKobo: 5000,
    colorRateKobo: 15000,
  });
  s.printShops.set('shop-blessed', {
    id: 'shop-blessed',
    name: 'Blessed Prints (Main Gate)',
    location: 'Main Gate',
    operatorUserId: 'user-shop2',
    chatId: 'chat-300l',
    isOpen: true,
    pausedReason: null,
    bwRateKobo: 5000,
    colorRateKobo: 15000,
  });

  // Seed Weekly Class Note
  s.notes.set('note-mth301', {
    id: 'note-mth301',
    courseCode: 'MTH 301',
    weekLabel: 'Week 4',
    title: 'Laplace Transforms Shortcut Notes',
    scholarLabel: 'Halima Yusuf (4.91 CGPA)',
    repLabel: 'Chidi "Prof" Okafor',
    weekPriceKobo: 10000,
    semesterPriceKobo: 60000,
    summaryPages: [{ heading: 'Page 1', body: 'L{e^(at)} = 1/(s-a)' }],
    mnemonics: [{ title: 'Sine vs Cos', hook: 'CoS carries S on its head!', explain: 's/(s^2+k^2)' }],
  });

  // Seed Ticket Event (2 VIP seats left to test oversell guard!)
  s.ticketEvents.set('evt-fyb-dinner', {
    id: 'evt-fyb-dinner',
    organizerUserId: 'user-chidi',
    organizerName: 'Aerospace FYB Committee',
    title: 'FYB Aerospace Dinner & Awards 2026',
    category: 'Dinner & Awards',
    eventDateLabel: 'Sat, Dec 26 • 7:00 PM',
    venue: 'Faculty Multipurpose Hall',
    eli5Desc: 'Single-use QR entry pass to FYB Dinner.',
    repCutKobo: 10000,
    tiers: [
      { id: 'reg', name: 'Regular Seat', priceKobo: 350000, feeKobo: 20000, maxSeats: 120, seatsLeft: 18, qtyUnit: 1 },
      { id: 'vip', name: 'VIP Front Row', priceKobo: 650000, feeKobo: 30000, maxSeats: 30, seatsLeft: 2, qtyUnit: 1 },
      { id: 'tbl5', name: 'Squad Table of 5', priceKobo: 2800000, feeKobo: 50000, maxSeats: 8, seatsLeft: 1, qtyUnit: 5 },
    ],
  });

  // Seed Roommate Listing (Phone hidden until ₦100 unlock!)
  s.roommates.set('rm-1', {
    id: 'rm-1',
    ownerUserId: 'user-chidi',
    ownerName: 'Musa Ibrahim',
    ownerPhone: '0809-221-4401',
    lodgeTitle: '2-Bed Self-Con • Behind Gate 2',
    budgetKobo: 12000000,
    requiredTags: ['#MaleOnly', '#NEPA_BandA', '#Borehole', '#5MinWalk'],
    optionalTags: ['#Neat', '#NightOwl'],
    description: 'Tiled room with wardrobes and prepaid meter.',
    isTaken: false,
  });

  return s;
}

export let store: CampusStore = createSeededStore();

export function resetStore(): void {
  store = createSeededStore();
}
