const encoder = new TextEncoder();

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function hmacHex(algo: 'SHA-256' | 'SHA-512', secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: algo },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
  return toHex(sig);
}

/** Verify Paystack x-paystack-signature (HMAC-SHA512 over raw request body) */
export async function verifyPaystackSignature(
  rawBody: string,
  signature: string | undefined,
  secret: string
): Promise<boolean> {
  if (!signature || !secret) return false;
  const expected = await hmacHex('SHA-512', secret, rawBody);
  return timingSafeEqual(expected.toLowerCase(), signature.trim().toLowerCase());
}

/** Sign offline QR payload with short HMAC-SHA256 tag so students cannot forge QR codes */
export async function signQrPayload(ref: string, subject: string, secret: string): Promise<string> {
  const base = `${ref.toUpperCase()}|${subject.toUpperCase()}`;
  const mac = (await hmacHex('SHA-256', secret, base)).slice(0, 12).toUpperCase();
  return `${base}|${mac}`;
}

/** Verify an offline QR payload's cryptographic signature */
export async function verifyQrPayload(rawQr: string, secret: string): Promise<{ valid: boolean; ref: string; subject: string }> {
  const parts = String(rawQr || '').trim().split('|');
  if (parts.length !== 3) return { valid: false, ref: '', subject: '' };
  const [ref, subject, mac] = parts;
  const expected = (await hmacHex('SHA-256', secret, `${ref.toUpperCase()}|${subject.toUpperCase()}`)).slice(0, 12).toUpperCase();
  return {
    valid: timingSafeEqual(expected, mac.toUpperCase()),
    ref: ref.toUpperCase(),
    subject: subject.toUpperCase(),
  };
}

/** Mask matric number for classmate social proof (AFIT/2023/0145 -> AFIT/2023/••45) */
export function maskMatric(matric: string): string {
  return String(matric || '').replace(/^([A-Z0-9]+\/\d{4}\/)\d{2}/i, '$1••');
}

/** Neutralize Excel CSV formula injection (=, +, -, @, tab, CR) */
export function escapeCsvCell(val: unknown): string {
  let s = String(val ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
}
