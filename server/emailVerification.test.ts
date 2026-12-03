import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildModerationStatusEmailContent,
  buildVerificationEmailContent,
  EmailVerificationStore,
  escapeHtml,
  generateSixDigitCode,
  MailTransporter,
  resolveGmailCredentials,
  sendListingModerationEmailViaGmail,
  sendVerificationEmailViaGmail,
  VERIFICATION_CODE_TTL_MS,
} from './emailVerification.ts';

test('generateSixDigitCode produces numeric 6-digit string', () => {
  for (let i = 0; i < 20; i += 1) {
    const code = generateSixDigitCode();
    assert.match(code, /^\d{6}$/);
  }
});

test('EmailVerificationStore stores code for 10 minutes, verifies once, and invalidates after use', () => {
  const store = new EmailVerificationStore();
  const start = 1_700_000_000_000;
  store.setCode('Student@UMI.ac.ma', '482910', start);

  // Wrong code fails
  const wrong = store.verifyCode('student@umi.ac.ma', '000000', start + 5_000);
  assert.deepEqual(wrong, { ok: false, reason: 'mismatch' });

  // Matching code within 10 minutes succeeds
  const ok = store.verifyCode('student@umi.ac.ma', '482910', start + 9 * 60 * 1000);
  assert.deepEqual(ok, { ok: true, email: 'student@umi.ac.ma' });

  // Reusing the same code fails because it is single-use
  const reused = store.verifyCode('student@umi.ac.ma', '482910', start + 9 * 60 * 1000 + 10);
  assert.deepEqual(reused, { ok: false, reason: 'not_found' });
});

test('EmailVerificationStore rejects expired codes after 10 minutes', () => {
  const store = new EmailVerificationStore();
  const start = 1_700_000_000_000;
  store.setCode('karim@ifri.ma', '123456', start);

  const expired = store.verifyCode(
    'karim@ifri.ma',
    '123456',
    start + VERIFICATION_CODE_TTL_MS + 1
  );
  assert.deepEqual(expired, { ok: false, reason: 'expired' });
});

test('EmailVerificationStore enforces max attempts and replaces old code on resend', () => {
  const store = new EmailVerificationStore({ maxAttempts: 3 });
  const start = 1_700_000_000_000;
  store.setCode('user@ifri.ma', '111111', start);

  assert.deepEqual(store.verifyCode('user@ifri.ma', '222222', start + 100), {
    ok: false,
    reason: 'mismatch',
  });
  assert.deepEqual(store.verifyCode('user@ifri.ma', '333333', start + 200), {
    ok: false,
    reason: 'mismatch',
  });
  assert.deepEqual(store.verifyCode('user@ifri.ma', '444444', start + 300), {
    ok: false,
    reason: 'too_many_attempts',
  });

  // Resending stores a fresh valid code
  store.setCode('user@ifri.ma', '654321', start + 1000);
  assert.deepEqual(store.verifyCode('user@ifri.ma', '654321', start + 2000), {
    ok: true,
    email: 'user@ifri.ma',
  });
});

test('buildVerificationEmailContent escapes HTML in name', () => {
  assert.equal(escapeHtml('<script>alert(1)</script>'), '&lt;script&gt;alert(1)&lt;/script&gt;');
  const content = buildVerificationEmailContent({
    name: '<b>Ahmed</b>',
    code: '987654',
    lang: 'ar',
  });
  assert.ok(content.html.includes('&lt;b&gt;Ahmed&lt;/b&gt;'));
  assert.ok(!content.html.includes('<b>Ahmed</b>'));
  assert.ok(content.html.includes('987654'));
});

test('resolveGmailCredentials reads GMAIL_USER and strips spaces in GMAIL_APP_PASSWORD', () => {
  const creds = resolveGmailCredentials({
    GMAIL_USER: ' myaccount@gmail.com ',
    GMAIL_APP_PASSWORD: 'abcd efgh ijkl mnop',
  });
  assert.deepEqual(creds, {
    user: 'myaccount@gmail.com',
    appPassword: 'abcdefghijklmnop',
  });
});

test('sendVerificationEmailViaGmail returns missing_credentials when env vars are unset', async () => {
  const res = await sendVerificationEmailViaGmail({
    to: 'test@umi.ac.ma',
    code: '123456',
    gmailUser: '',
    gmailAppPassword: '',
  });
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'missing_credentials');
  assert.equal(res.status, 503);
});

test('sendVerificationEmailViaGmail sends mail via Nodemailer transporter and handles SMTP failures', async () => {
  const sentMessages: Array<{
    from: string;
    to: string;
    subject: string;
    text: string;
    html: string;
  }> = [];

  const mockTransporter: MailTransporter = {
    async sendMail(mailOptions) {
      sentMessages.push(mailOptions);
      return { messageId: '<msg-123@gmail.com>' };
    },
  };

  const okRes = await sendVerificationEmailViaGmail({
    to: 'Student@UMI.ac.ma',
    name: 'Salma',
    code: '741852',
    lang: 'fr',
    gmailUser: 'ifri.sender@gmail.com',
    gmailAppPassword: 'abcd efgh ijkl mnop',
    transporter: mockTransporter,
  });

  assert.equal(okRes.ok, true);
  assert.equal(okRes.messageId, '<msg-123@gmail.com>');
  assert.equal(sentMessages.length, 1);
  assert.equal(sentMessages[0].from, 'IFRI Errachidia <ifri.sender@gmail.com>');
  assert.equal(sentMessages[0].to, 'student@umi.ac.ma');
  assert.ok(sentMessages[0].html.includes('741852'));

  const failingTransporter: MailTransporter = {
    async sendMail() {
      throw new Error('Invalid login');
    },
  };

  const failRes = await sendVerificationEmailViaGmail({
    to: 'student@umi.ac.ma',
    code: '741852',
    gmailUser: 'ifri.sender@gmail.com',
    gmailAppPassword: 'wrongpassword',
    transporter: failingTransporter,
  });

  assert.equal(failRes.ok, false);
  assert.equal(failRes.errorCode, 'smtp_error');
  assert.equal(failRes.status, 502);
});

test('buildVerificationEmailContent generates localized password reset copy when purpose is reset', () => {
  const arReset = buildVerificationEmailContent({
    code: '654321',
    lang: 'ar',
    purpose: 'reset',
  });
  assert.ok(arReset.subject.includes('استعادة كلمة السر'));
  assert.ok(arReset.html.includes('654321'));

  const frReset = buildVerificationEmailContent({
    code: '654321',
    lang: 'fr',
    purpose: 'reset',
  });
  assert.ok(frReset.subject.includes('Réinitialisation du mot de passe'));
  assert.ok(frReset.html.includes('654321'));
});

test('buildModerationStatusEmailContent escapes HTML and formats approved/rejected notices', () => {
  const approvedAr = buildModerationStatusEmailContent({
    ownerName: '<script>alert(1)</script>',
    listingTitle: 'ستوديو قرب الكلية',
    status: 'approved',
    lang: 'ar',
  });
  assert.ok(approvedAr.subject.includes('تمت الموافقة'));
  assert.ok(!approvedAr.html.includes('<script>'));
  assert.ok(approvedAr.html.includes('&lt;script&gt;'));

  const rejectedFr = buildModerationStatusEmailContent({
    ownerName: 'Lahcen',
    listingTitle: 'Studio Centre',
    status: 'rejected',
    reason: 'Photos floues',
    lang: 'fr',
  });
  assert.ok(rejectedFr.subject.includes('Annonce refusée'));
  assert.ok(rejectedFr.html.includes('Photos floues'));
});

test('sendListingModerationEmailViaGmail skips gracefully when SMTP credentials are absent and sends via mock transporter', async () => {
  const missingRes = await sendListingModerationEmailViaGmail({
    to: 'owner@example.com',
    listingTitle: 'Appartement Targa',
    status: 'approved',
    gmailUser: '',
    gmailAppPassword: '',
  });
  assert.equal(missingRes.ok, false);
  assert.equal(missingRes.errorCode, 'missing_credentials');

  let capturedSubject = '';
  const okRes = await sendListingModerationEmailViaGmail({
    to: 'owner@example.com',
    listingTitle: 'Appartement Targa',
    status: 'approved',
    gmailUser: 'ifri.sender@gmail.com',
    gmailAppPassword: 'abcd efgh ijkl mnop',
    transporter: {
      async sendMail(opts) {
        capturedSubject = opts.subject;
        return { messageId: '<ok-1>' };
      },
    },
  });
  assert.equal(okRes.ok, true);
  assert.ok(capturedSubject.includes('Appartement Targa'));
});


