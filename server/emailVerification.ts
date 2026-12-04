import crypto from 'node:crypto';
import nodemailer from 'nodemailer';

export const VERIFICATION_CODE_TTL_MS = 10 * 60 * 1000; // 10 minutes
export const MAX_VERIFICATION_ATTEMPTS = 5;

export interface VerificationRecord {
  codeHash: string;
  expiresAt: number;
  attempts: number;
  createdAt: number;
}

export type VerifyCodeResult =
  | { ok: true; email: string }
  | {
      ok: false;
      reason:
        | 'invalid_email'
        | 'invalid_format'
        | 'not_found'
        | 'expired'
        | 'too_many_attempts'
        | 'mismatch';
    };

export interface SendEmailResult {
  ok: boolean;
  status: number;
  messageId?: string;
  errorCode?: 'missing_credentials' | 'smtp_error';
}

export interface MailTransporter {
  sendMail(mailOptions: {
    from: string;
    to: string;
    subject: string;
    text: string;
    html: string;
  }): Promise<{ messageId?: string }>;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmailAddress(email: string): boolean {
  const trimmed = email.trim();
  if (trimmed.length === 0 || trimmed.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

export function generateSixDigitCode(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export function hashVerificationCode(email: string, code: string): string {
  return crypto
    .createHash('sha256')
    .update(`${normalizeEmail(email)}:${code.trim()}`)
    .digest('hex');
}

export function escapeHtml(input: string): string {
  return input
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export class EmailVerificationStore {
  private readonly records = new Map<string, VerificationRecord>();
  private readonly ttlMs: number;
  private readonly maxAttempts: number;

  constructor(options?: { ttlMs?: number; maxAttempts?: number }) {
    this.ttlMs = options?.ttlMs ?? VERIFICATION_CODE_TTL_MS;
    this.maxAttempts = options?.maxAttempts ?? MAX_VERIFICATION_ATTEMPTS;
  }

  setCode(email: string, code: string, now = Date.now()): VerificationRecord {
    const key = normalizeEmail(email);
    this.pruneExpired(now);
    const record: VerificationRecord = {
      codeHash: hashVerificationCode(key, code),
      expiresAt: now + this.ttlMs,
      attempts: 0,
      createdAt: now,
    };
    this.records.set(key, record);
    return record;
  }

  deleteCode(email: string): void {
    this.records.delete(normalizeEmail(email));
  }

  getRecord(email: string): VerificationRecord | undefined {
    return this.records.get(normalizeEmail(email));
  }

  verifyCode(email: string, code: string, now = Date.now()): VerifyCodeResult {
    const key = normalizeEmail(email);
    if (!isValidEmailAddress(key)) {
      return { ok: false, reason: 'invalid_email' };
    }

    const cleanCode = code.trim();
    if (!/^\d{6}$/.test(cleanCode)) {
      return { ok: false, reason: 'invalid_format' };
    }

    const record = this.records.get(key);
    if (!record) {
      return { ok: false, reason: 'not_found' };
    }

    if (now > record.expiresAt) {
      this.records.delete(key);
      return { ok: false, reason: 'expired' };
    }

    if (record.attempts >= this.maxAttempts) {
      this.records.delete(key);
      return { ok: false, reason: 'too_many_attempts' };
    }

    const expectedBuf = Buffer.from(record.codeHash, 'hex');
    const actualBuf = Buffer.from(hashVerificationCode(key, cleanCode), 'hex');
    const matches =
      expectedBuf.length === actualBuf.length &&
      crypto.timingSafeEqual(expectedBuf, actualBuf);

    if (!matches) {
      record.attempts += 1;
      if (record.attempts >= this.maxAttempts) {
        this.records.delete(key);
        return { ok: false, reason: 'too_many_attempts' };
      }
      return { ok: false, reason: 'mismatch' };
    }

    this.records.delete(key);
    return { ok: true, email: key };
  }

  pruneExpired(now = Date.now()): void {
    for (const [key, record] of this.records.entries()) {
      if (now > record.expiresAt) {
        this.records.delete(key);
      }
    }
  }
}

export function resolveGmailCredentials(env: NodeJS.ProcessEnv = process.env): {
  user: string;
  appPassword: string;
} {
  const user = (env.MAIL_FROM || '').trim();
  const appPassword = (env.BREVO_API_KEY || '').trim();
  return { user, appPassword };
}

export function createGmailTransporter(user: string, apiKey: string): MailTransporter {
  return {
    async sendMail(mail) {
      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sender: { name: 'IFRI Errachidia', email: user },
          to: [{ email: mail.to }],
          subject: mail.subject,
          textContent: mail.text,
          htmlContent: mail.html,
        }),
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) {
        console.error('Brevo error:', res.status, await res.text());
        throw new Error('Brevo send failed');
      }
      const data = (await res.json()) as { messageId?: string };
      return { messageId: data.messageId };
    },
  };
}

export function buildVerificationEmailContent(params: {
  name?: string;
  code: string;
  lang?: 'ar' | 'fr';
  purpose?: 'register' | 'reset';
}) {
  const lang = params.lang === 'fr' ? 'fr' : 'ar';
  const purpose = params.purpose === 'reset' ? 'reset' : 'register';
  const safeName = escapeHtml((params.name || '').trim());
  const safeCode = escapeHtml(params.code);

  if (lang === 'fr') {
    const greeting = safeName ? `Bonjour ${safeName},` : 'Bonjour,';
    if (purpose === 'reset') {
      return {
        subject: `${params.code} — Réinitialisation du mot de passe IFRI (Errachidia)`,
        text: `${greeting}\n\nVotre code pour réinitialiser votre mot de passe IFRI est : ${params.code}\nCe code est valable pendant 10 minutes.\n\nSi vous n'avez pas demandé cette réinitialisation, ignorez cet e-mail.`,
        html: `
          <div dir="ltr" style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;background:#ffffff;color:#0f172a;">
            <h2 style="margin:0 0 12px;color:#0f766e;">IFRI — Errachidia</h2>
            <p style="margin:0 0 12px;font-size:15px;line-height:1.6;">${greeting}</p>
            <p style="margin:0 0 16px;font-size:15px;line-height:1.6;">Utilisez le code ci-dessous pour réinitialiser votre mot de passe :</p>
            <div style="margin:20px 0;padding:16px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;text-align:center;font-size:28px;font-weight:700;letter-spacing:6px;color:#0f172a;">
              ${safeCode}
            </div>
            <p style="margin:0;font-size:13px;color:#475569;">Ce code expire dans <strong>10 minutes</strong>.</p>
          </div>
        `,
      };
    }

    return {
      subject: `${params.code} — Code de vérification IFRI (Errachidia)`,
      text: `${greeting}\n\nVotre code de vérification IFRI est : ${params.code}\nCe code est valable pendant 10 minutes.\n\nSi vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail.`,
      html: `
        <div dir="ltr" style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;background:#ffffff;color:#0f172a;">
          <h2 style="margin:0 0 12px;color:#0f766e;">IFRI — Errachidia</h2>
          <p style="margin:0 0 12px;font-size:15px;line-height:1.6;">${greeting}</p>
          <p style="margin:0 0 16px;font-size:15px;line-height:1.6;">Utilisez le code ci-dessous pour confirmer votre adresse e-mail et activer votre compte :</p>
          <div style="margin:20px 0;padding:16px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;text-align:center;font-size:28px;font-weight:700;letter-spacing:6px;color:#0f172a;">
            ${safeCode}
          </div>
          <p style="margin:0;font-size:13px;color:#475569;">Ce code expire dans <strong>10 minutes</strong>.</p>
        </div>
      `,
    };
  }

  const greeting = safeName ? `مرحبًا ${safeName}،` : 'مرحبًا،';
  if (purpose === 'reset') {
    return {
      subject: `${params.code} — رمز استعادة كلمة السر في منصة IFRI (الرشيدية)`,
      text: `${greeting}\n\nرمز استعادة كلمة السر الخاصة بحسابك في منصة IFRI هو: ${params.code}\nصلاحية هذا الرمز 10 دقائق.\n\nإذا لم تطلب استعادة كلمة السر، يمكنك تجاهل هذه الرسالة.`,
      html: `
        <div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;background:#ffffff;color:#0f172a;">
          <h2 style="margin:0 0 12px;color:#0f766e;">منصة IFRI — الرشيدية</h2>
          <p style="margin:0 0 12px;font-size:15px;line-height:1.7;">${greeting}</p>
          <p style="margin:0 0 16px;font-size:15px;line-height:1.7;">أدخل رمز التحقق التالي لاستعادة وتحديث كلمة السر الخاصة بحسابك:</p>
          <div dir="ltr" style="margin:20px 0;padding:16px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;text-align:center;font-size:28px;font-weight:700;letter-spacing:6px;color:#0f172a;">
            ${safeCode}
          </div>
          <p style="margin:0;font-size:13px;color:#475569;">تنتهي صلاحية هذا الرمز خلال <strong>10 دقائق</strong>.</p>
        </div>
      `,
    };
  }

  return {
    subject: `${params.code} — رمز التحقق من بريدك في منصة IFRI (الرشيدية)`,
    text: `${greeting}\n\nرمز التحقق الخاص بك في منصة IFRI هو: ${params.code}\nصلاحية هذا الرمز 10 دقائق.\n\nإذا لم تطلب إنشاء حساب، يمكنك تجاهل هذه الرسالة.`,
    html: `
      <div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;background:#ffffff;color:#0f172a;">
        <h2 style="margin:0 0 12px;color:#0f766e;">منصة IFRI — الرشيدية</h2>
        <p style="margin:0 0 12px;font-size:15px;line-height:1.7;">${greeting}</p>
        <p style="margin:0 0 16px;font-size:15px;line-height:1.7;">أدخل رمز التحقق التالي لتأكيد بريدك الإلكتروني وتفعيل حسابك على منصة IFRI:</p>
        <div dir="ltr" style="margin:20px 0;padding:16px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;text-align:center;font-size:28px;font-weight:700;letter-spacing:6px;color:#0f172a;">
          ${safeCode}
        </div>
        <p style="margin:0;font-size:13px;color:#475569;">تنتهي صلاحية هذا الرمز خلال <strong>10 دقائق</strong>.</p>
      </div>
    `,
  };
}

export async function sendVerificationEmailViaGmail(params: {
  to: string;
  name?: string;
  code: string;
  lang?: 'ar' | 'fr';
  purpose?: 'register' | 'reset';
  gmailUser?: string;
  gmailAppPassword?: string;
  transporter?: MailTransporter;
}): Promise<SendEmailResult> {
  const envCreds = resolveGmailCredentials();
  const gmailUser = (params.gmailUser ?? envCreds.user).trim();
  const gmailAppPassword = (params.gmailAppPassword ?? envCreds.appPassword)
    .replace(/\s+/g, '')
    .trim();

  if (!gmailUser || !gmailAppPassword) {
    return {
      ok: false,
      status: 503,
      errorCode: 'missing_credentials',
    };
  }

  const content = buildVerificationEmailContent({
    name: params.name,
    code: params.code,
    lang: params.lang,
    purpose: params.purpose,
  });

  const transporter =
    params.transporter ?? createGmailTransporter(gmailUser, gmailAppPassword);

  try {
    const info = await transporter.sendMail({
      from: `IFRI Errachidia <${gmailUser}>`,
      to: normalizeEmail(params.to),
      subject: content.subject,
      text: content.text,
      html: content.html,
    });

    return {
      ok: true,
      status: 200,
      messageId: info?.messageId,
    };
  } catch {
    return {
      ok: false,
      status: 502,
      errorCode: 'smtp_error',
    };
  }
}

export function buildModerationStatusEmailContent(params: {
  ownerName?: string;
  listingTitle: string;
  status: 'approved' | 'rejected';
  reason?: string;
  lang?: 'ar' | 'fr';
}) {
  const lang = params.lang === 'fr' ? 'fr' : 'ar';
  const safeOwner = escapeHtml((params.ownerName || '').trim());
  const safeTitle = escapeHtml((params.listingTitle || '').trim() || 'IFRI Listing');
  const safeReason = escapeHtml((params.reason || '').trim());

  if (lang === 'fr') {
    const greeting = safeOwner ? `Bonjour ${safeOwner},` : 'Bonjour,';
    if (params.status === 'approved') {
      return {
        subject: `Annonce approuvée et publiée sur IFRI — ${safeTitle}`,
        text: `${greeting}\n\nVotre annonce "${params.listingTitle}" a été approuvée par l'administrateur et est désormais visible aux chercheurs de logement à Errachidia.`,
        html: `
          <div dir="ltr" style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;background:#ffffff;color:#0f172a;">
            <h2 style="margin:0 0 12px;color:#0f766e;">IFRI — Errachidia</h2>
            <p style="margin:0 0 12px;font-size:15px;line-height:1.6;">${greeting}</p>
            <p style="margin:0 0 14px;font-size:15px;line-height:1.6;">Bonne nouvelle : votre annonce <strong>${safeTitle}</strong> a été approuvée et publiée publiquement sur la plateforme IFRI.</p>
          </div>
        `,
      };
    }

    return {
      subject: `Annonce refusée lors de la modération IFRI — ${safeTitle}`,
      text: `${greeting}\n\nVotre annonce "${params.listingTitle}" n'a pas été approuvée.${params.reason ? `\nMotif : ${params.reason}` : ''}\nVous pouvez la modifier depuis votre espace propriétaire puis la soumettre à nouveau.`,
      html: `
        <div dir="ltr" style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;background:#ffffff;color:#0f172a;">
          <h2 style="margin:0 0 12px;color:#be123c;">IFRI — Errachidia</h2>
          <p style="margin:0 0 12px;font-size:15px;line-height:1.6;">${greeting}</p>
          <p style="margin:0 0 12px;font-size:15px;line-height:1.6;">Votre annonce <strong>${safeTitle}</strong> a été refusée lors de la pré-modération.</p>
          ${safeReason ? `<div style="margin:14px 0;padding:12px;background:#fff1f2;border:1px solid #fecdd3;border-radius:8px;font-size:14px;color:#881337;"><strong>Motif :</strong> ${safeReason}</div>` : ''}
        </div>
      `,
    };
  }

  const greeting = safeOwner ? `مرحبًا ${safeOwner}،` : 'مرحبًا،';
  if (params.status === 'approved') {
    return {
      subject: `تمت الموافقة على إعلانك ونشره في منصة IFRI — ${safeTitle}`,
      text: `${greeting}\n\nتمت مراجعة والموافقة على إعلانك "${params.listingTitle}" وأصبح ظاهرًا الآن للطلبة والباحثين عن سكن في الرشيدية.`,
      html: `
        <div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;background:#ffffff;color:#0f172a;">
          <h2 style="margin:0 0 12px;color:#0f766e;">منصة IFRI — الرشيدية</h2>
          <p style="margin:0 0 12px;font-size:15px;line-height:1.7;">${greeting}</p>
          <p style="margin:0 0 14px;font-size:15px;line-height:1.7;">نبشّرك بأنه تمت الموافقة على إعلانك <strong>${safeTitle}</strong> ونشره للعموم في مدينة الرشيدية.</p>
        </div>
      `,
    };
  }

  return {
    subject: `تحديث حول إعلانك في منصة IFRI — ${safeTitle}`,
    text: `${greeting}\n\nتعذر قبول إعلانك "${params.listingTitle}" أثناء المراجعة.${params.reason ? `\nالسبب: ${params.reason}` : ''}\nيمكنك تعديل الإعلان من لوحة المالك لإعادة إرساله للمراجعة.`,
    html: `
      <div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;background:#ffffff;color:#0f172a;">
        <h2 style="margin:0 0 12px;color:#be123c;">منصة IFRI — الرشيدية</h2>
        <p style="margin:0 0 12px;font-size:15px;line-height:1.7;">${greeting}</p>
        <p style="margin:0 0 12px;font-size:15px;line-height:1.7;">تم رفض إعلانك <strong>${safeTitle}</strong> خلال المراجعة القبلية.</p>
        ${safeReason ? `<div style="margin:14px 0;padding:12px;background:#fff1f2;border:1px solid #fecdd3;border-radius:8px;font-size:14px;color:#881337;"><strong>سبب الرفض:</strong> ${safeReason}</div>` : ''}
      </div>
    `,
  };
}

export async function sendListingModerationEmailViaGmail(params: {
  to: string;
  ownerName?: string;
  listingTitle: string;
  status: 'approved' | 'rejected';
  reason?: string;
  lang?: 'ar' | 'fr';
  gmailUser?: string;
  gmailAppPassword?: string;
  transporter?: MailTransporter;
}): Promise<SendEmailResult> {
  if (!isValidEmailAddress(params.to)) {
    return { ok: false, status: 400, errorCode: 'smtp_error' };
  }

  const envCreds = resolveGmailCredentials();
  const gmailUser = (params.gmailUser ?? envCreds.user).trim();
  const gmailAppPassword = (params.gmailAppPassword ?? envCreds.appPassword)
    .replace(/\s+/g, '')
    .trim();

  if (!gmailUser || !gmailAppPassword) {
    return {
      ok: false,
      status: 503,
      errorCode: 'missing_credentials',
    };
  }

  const content = buildModerationStatusEmailContent({
    ownerName: params.ownerName,
    listingTitle: params.listingTitle,
    status: params.status,
    reason: params.reason,
    lang: params.lang,
  });

  const transporter =
    params.transporter ?? createGmailTransporter(gmailUser, gmailAppPassword);

  try {
    const info = await transporter.sendMail({
      from: `IFRI Errachidia <${gmailUser}>`,
      to: normalizeEmail(params.to),
      subject: content.subject,
      text: content.text,
      html: content.html,
    });

    return {
      ok: true,
      status: 200,
      messageId: info?.messageId,
    };
  } catch {
    return {
      ok: false,
      status: 502,
      errorCode: 'smtp_error',
    };
  }
}
