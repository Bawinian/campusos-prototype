import type { Bindings } from '../types';

export interface EmailPayload {
  to: string;
  subject: string;
  html: string;
}

/**
 * Sends transactional notifications via Brevo REST API (300/day free, zero custom domain needed).
 * Falls back cleanly to a recorded mock log when BREVO_API_KEY is not configured.
 */
export const sentEmailsLog: EmailPayload[] = [];

export async function sendNotificationEmail(env: Bindings, payload: EmailPayload): Promise<{ sent: boolean; mode: 'brevo' | 'mock' }> {
  if (!env.BREVO_API_KEY) {
    sentEmailsLog.push(payload);
    return { sent: true, mode: 'mock' };
  }

  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': env.BREVO_API_KEY,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      sender: {
        name: env.BREVO_SENDER_NAME || 'CampusOS',
        email: env.BREVO_SENDER_EMAIL || 'noreply@campusos.ng',
      },
      to: [{ email: payload.to }],
      subject: payload.subject,
      htmlContent: payload.html,
    }),
  });

  return { sent: res.ok, mode: 'brevo' };
}
