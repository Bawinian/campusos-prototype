export interface Bindings {
  SUPABASE_URL?: string;
  SUPABASE_ANON_KEY?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  PAYSTACK_PUBLIC_KEY?: string;
  PAYSTACK_SECRET_KEY?: string;
  BREVO_API_KEY?: string;
  BREVO_SENDER_EMAIL?: string;
  BREVO_SENDER_NAME?: string;
  QR_HMAC_SECRET?: string;
  JWT_SECRET?: string;
  FRONTEND_ORIGIN?: string;
  MEDIA_BUCKET?: R2Bucket;
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  idType: 'matric' | 'jamb';
  matricNo: string;
  matricEditCount: number;
  level: '100L' | '200L' | '300L' | '400L' | '500L' | '600L' | 'Spillover' | 'Alumni';
  admissionYear?: number;
  dept: string;
  whatsappPhone: string;
  verifiedTier2: boolean;
  verifiedVia: string | null;
  vouchedBy?: string | null;
  paystackSubaccountCode?: string | null;
}

export type PaymentDomain =
  | 'campaign'
  | 'note'
  | 'print'
  | 'pq'
  | 'tutor_group'
  | 'tutor_lock'
  | 'fyp'
  | 'ticket'
  | 'errand_tip'
  | 'roommate_unlock';

export interface PaymentRecord {
  id: string;
  reference: string;
  paystackReference: string | null;
  payerUserId: string | null;
  payerName: string;
  payerMatric: string;
  payerPhone: string;
  domain: PaymentDomain;
  entityId: string;
  amountKobo: number;
  feeKobo: number;
  method: 'paystack' | 'cash';
  status: 'pending' | 'success' | 'failed';
  metadata: Record<string, unknown>;
  createdAt: string;
  paidAt: string | null;
}

export interface AppVariables {
  user: User;
}
