import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  EmailVerificationStore,
  generateSixDigitCode,
  isValidEmailAddress,
  normalizeEmail,
  sendListingModerationEmailViaGmail,
  sendVerificationEmailViaGmail,
} from './server/emailVerification.ts';
import {
  AdminSessionManager,
  detectValidMediaBuffer,
  ModerationStore,
} from './server/moderationStore.ts';
import {
  deleteCloudinaryAssetsByUrls,
  resolveCloudinaryConfig,
  uploadValidatedMediaToCloudinary,
} from './server/cloudinaryMedia.ts';
import type { Listing, ModerationStatus } from './src/types/housing.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const verificationStore = new EmailVerificationStore();
const moderationStore = new ModerationStore({
  dataFilePath: path.resolve(__dirname, 'storage', 'db.json'),
  uploadsDir: path.resolve(__dirname, 'storage', 'uploads'),
});
const adminSessionManager = new AdminSessionManager();
const ADMIN_OWNER_EMAIL = 'lhcenoukhwawou500@gmail.com';

function getLocalizedError(
  lang: 'ar' | 'fr',
  key:
    | 'invalidEmail'
    | 'missingCredentials'
    | 'sendFailed'
    | 'invalidFormat'
    | 'notFound'
    | 'expired'
    | 'tooManyAttempts'
    | 'mismatch'
) {
  const messages = {
    ar: {
      invalidEmail: 'يرجى إدخال بريد إلكتروني صحيح.',
      missingCredentials:
        'تعذر الإرسال: يرجى إعداد متغيري البيئة GMAIL_USER و GMAIL_APP_PASSWORD على الخادم.',
      sendFailed:
        'تعذر إرسال رمز التحقق عبر Gmail SMTP حاليًا. يرجى التأكد من صحة البريد وإعدادات الخادم ثم المحاولة مجددًا.',
      invalidFormat: 'يجب أن يتكون رمز التحقق من 6 أرقام.',
      notFound: 'لا يوجد رمز تحقق نشط لهذا البريد الإلكتروني. اطلب إرسال رمز جديد.',
      expired: 'انتهت صلاحية رمز التحقق (10 دقائق). يرجى الضغط على "إعادة إرسال الرمز".',
      tooManyAttempts: 'تم تجاوز الحد الأقصى لمحاولات التحقق. يرجى طلب رمز جديد.',
      mismatch: 'رمز التحقق غير صحيح. يرجى مراجعة بريدك الإلكتروني والمحاولة مجددًا.',
    },
    fr: {
      invalidEmail: 'Veuillez saisir une adresse e-mail valide.',
      missingCredentials:
        'Envoi impossible : configurez les variables serveur GMAIL_USER et GMAIL_APP_PASSWORD.',
      sendFailed:
        'Impossible d’envoyer le code via Gmail SMTP pour le moment. Veuillez réessayer.',
      invalidFormat: 'Le code de vérification doit contenir exactement 6 chiffres.',
      notFound: 'Aucun code actif trouvé pour cet e-mail. Veuillez demander un nouveau code.',
      expired: 'Le code de vérification a expiré (10 minutes). Cliquez sur « Renvoyer le code ».',
      tooManyAttempts: 'Trop de tentatives incorrectes. Veuillez demander un nouveau code.',
      mismatch: 'Code de vérification incorrect. Veuillez vérifier votre boîte mail.',
    },
  };
  return messages[lang][key];
}

export function createApp() {
  const app = express();
  app.use(express.json({ limit: '128kb' }));

  const requireAdminAuth = (
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    const session = adminSessionManager.verifyBearerHeader(req.headers.authorization);
    if (!session) {
      res.status(401).json({ ok: false, error: 'Admin authentication required.' });
      return;
    }
    next();
  };

  app.get('/api/maps-config', (_req, res) => {
    const apiKey =
      process.env.VITE_GOOGLE_MAPS_API_KEY ||
      process.env.GOOGLE_MAPS_API_KEY ||
      '';
    res.status(200).json({ apiKey });
  });

  // Safe uploaded media serving (confined strictly to storage/uploads)
  app.get('/uploads/:filename', (req, res) => {
    const safePath = moderationStore.resolveSafeUploadPath(req.params.filename);
    if (!safePath || !fs.existsSync(safePath)) {
      res.status(404).json({ ok: false, error: 'Media file not found.' });
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.sendFile(safePath);
  });

  // Upload JPG, PNG, WEBP images (<=5MB) or MP4 videos (<=25MB)
  // Uses Cloudinary when configured, with local confined fallback if unset
  app.post(
    '/api/media/upload',
    express.raw({
      type: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'video/mp4'],
      limit: '26mb',
    }),
    async (req, res) => {
      const ownerEmailHeader =
        typeof req.headers['x-owner-email'] === 'string' ? req.headers['x-owner-email'] : undefined;
      const ownerIdHeader =
        typeof req.headers['x-owner-id'] === 'string' ? req.headers['x-owner-id'] : undefined;

      if (moderationStore.isUserBlocked(ownerEmailHeader, ownerIdHeader)) {
        res.status(403).json({
          ok: false,
          errorCode: 'user_blocked',
          error: 'Account blocked by administrator.',
        });
        return;
      }

      if (!Buffer.isBuffer(req.body)) {
        res.status(415).json({
          ok: false,
          error: 'Unsupported media format. Only JPG, PNG, WEBP images and MP4 videos are allowed.',
        });
        return;
      }

      const contentType =
        typeof req.headers['content-type'] === 'string' ? req.headers['content-type'] : '';

      const detected = detectValidMediaBuffer(req.body, contentType);
      if (!detected.ok) {
        res.status(detected.status).json({ ok: false, error: detected.error });
        return;
      }

      const cloudConfig = resolveCloudinaryConfig();
      if (cloudConfig.configured) {
        const cloudResult = await uploadValidatedMediaToCloudinary({
          buffer: req.body,
          kind: detected.kind,
          ext: detected.ext,
          mimeType: detected.mimeType,
          config: cloudConfig,
        });
        if (!cloudResult.ok) {
          res.status(cloudResult.status).json({ ok: false, error: cloudResult.error });
          return;
        }
        res.status(201).json({
          ok: true,
          url: cloudResult.url,
          publicId: cloudResult.publicId,
          provider: 'cloudinary',
          kind: cloudResult.kind,
          mimeType: cloudResult.mimeType,
          sizeBytes: cloudResult.sizeBytes,
        });
        return;
      }

      const saved = moderationStore.saveMediaFile(req.body, contentType);
      if (!saved.ok) {
        res.status(saved.status).json({ ok: false, error: saved.error });
        return;
      }

      res.status(201).json({
        ok: true,
        url: saved.url,
        provider: 'local',
        kind: saved.kind,
        mimeType: saved.mimeType,
        sizeBytes: saved.sizeBytes,
      });
    }
  );

  // Blocked user status check
  app.post('/api/auth/check-status', (req, res) => {
    const body = (req.body ?? {}) as { email?: unknown; userId?: unknown };
    const email = typeof body.email === 'string' ? body.email : undefined;
    const userId = typeof body.userId === 'string' ? body.userId : undefined;
    const blocked = moderationStore.isUserBlocked(email, userId);
    res.status(200).json({ ok: true, blocked });
  });

  // Public approved listings ONLY
  app.get('/api/listings', (_req, res) => {
    res.status(200).json({
      ok: true,
      listings: moderationStore.getPublicApprovedListings(),
    });
  });

  // Public single approved listing ONLY
  app.get('/api/listings/:id', (req, res) => {
    const publicListing = moderationStore.getPublicListingById(req.params.id);
    if (!publicListing) {
      res.status(404).json({ ok: false, error: 'Listing not found or awaiting moderation.' });
      return;
    }
    res.status(200).json({ ok: true, listing: publicListing });
  });

  // Owner's own listings (includes pending, approved, rejected + rejectionReason)
  app.get('/api/my-listings', (req, res) => {
    const ownerId = typeof req.query.ownerId === 'string' ? req.query.ownerId.trim() : '';
    const ownerEmail = typeof req.query.ownerEmail === 'string' ? req.query.ownerEmail.trim() : undefined;
    if (!ownerId && !ownerEmail) {
      res.status(400).json({ ok: false, error: 'ownerId or ownerEmail is required.' });
      return;
    }
    const blocked = moderationStore.isUserBlocked(ownerEmail, ownerId);
    res.status(200).json({
      ok: true,
      blocked,
      listings: moderationStore.getOwnerListings(ownerId, ownerEmail),
    });
  });

  // Create listing -> ALWAYS defaults to status = "pending"
  app.post('/api/listings', (req, res) => {
    const body = (req.body ?? {}) as Partial<Listing>;
    if (!body.ownerId || !body.district || !body.propertyType) {
      res.status(400).json({ ok: false, error: 'Missing required listing fields.' });
      return;
    }

    const result = moderationStore.createListing({
      id: typeof body.id === 'string' ? body.id : undefined,
      ownerId: String(body.ownerId),
      ownerName: typeof body.ownerName === 'string' ? body.ownerName : undefined,
      ownerEmail: typeof body.ownerEmail === 'string' ? body.ownerEmail : body.contact?.email,
      city: 'Errachidia',
      district: body.district,
      addressAr: String(body.addressAr || ''),
      addressFr: String(body.addressFr || ''),
      titleAr: String(body.titleAr || ''),
      titleFr: String(body.titleFr || ''),
      descriptionAr: String(body.descriptionAr || ''),
      descriptionFr: String(body.descriptionFr || ''),
      priceMAD: Number(body.priceMAD || 0),
      rooms: Number(body.rooms || 1),
      propertyType: body.propertyType,
      amenities: Array.isArray(body.amenities) ? body.amenities : [],
      photos: Array.isArray(body.photos) ? body.photos : [],
      videos: Array.isArray(body.videos) ? body.videos : [],
      coordinates: body.coordinates ?? { lat: 31.9314, lng: -4.4266 },
      contact: body.contact ?? {
        contactName: '',
        phone: '',
        whatsapp: '',
        email: '',
        sharePhone: false,
        shareWhatsapp: false,
        shareEmail: false,
        preferredHoursAr: '',
        preferredHoursFr: '',
      },
      available: typeof body.available === 'boolean' ? body.available : true,
      legalConfirmed: body.legalConfirmed === true,
    });

    if (!result.ok) {
      res.status(result.status).json({
        ok: false,
        errorCode: result.errorCode,
        error: result.error,
      });
      return;
    }

    res.status(201).json({ ok: true, listing: result.listing });
  });

  // Update listing by owner
  app.put('/api/listings/:id', (req, res) => {
    const body = (req.body ?? {}) as Partial<Listing> & {
      ownerId?: string;
      ownerEmail?: string;
    };
    const ownerId = typeof body.ownerId === 'string' ? body.ownerId : '';
    const ownerEmail = typeof body.ownerEmail === 'string' ? body.ownerEmail : undefined;
    if (!ownerId) {
      res.status(400).json({ ok: false, error: 'ownerId is required.' });
      return;
    }

    const { ownerId: _ignoredId, ownerEmail: _ignoredEmail, ...patch } = body;
    const result = moderationStore.updateListingByOwner(
      req.params.id,
      ownerId,
      ownerEmail,
      patch
    );
    if (!result.ok) {
      res.status(result.status).json({
        ok: false,
        errorCode: result.errorCode,
        error: result.error,
      });
      return;
    }

    res.status(200).json({ ok: true, listing: result.listing });
  });

  // Delete listing by owner
  app.delete('/api/listings/:id', (req, res) => {
    const ownerId = typeof req.query.ownerId === 'string' ? req.query.ownerId : '';
    const ownerEmail = typeof req.query.ownerEmail === 'string' ? req.query.ownerEmail : undefined;
    if (!ownerId) {
      res.status(400).json({ ok: false, error: 'ownerId is required.' });
      return;
    }
    const result = moderationStore.deleteListingByOwner(req.params.id, ownerId, ownerEmail);
    if (!result.ok) {
      res.status(result.status).json({ ok: false, error: result.error });
      return;
    }
    res.status(200).json(result);
  });

  // Secondary safety net: Public report button (3+ reports -> auto-revert to pending)
  app.post('/api/listings/:id/report', (req, res) => {
    const body = (req.body ?? {}) as { reason?: unknown; reporterEmail?: unknown };
    const reason = typeof body.reason === 'string' ? body.reason : '';
    const reporterEmail =
      typeof body.reporterEmail === 'string' ? body.reporterEmail : undefined;
    const result = moderationStore.reportListing(req.params.id, reason, reporterEmail);
    if (!result.ok) {
      res.status(result.status).json({ ok: false, error: result.error });
      return;
    }
    res.status(200).json(result);
  });

  // ---- Protected Admin Moderation API ----

  app.get('/api/admin/session-status', (req, res) => {
    const config = moderationStore.getAdminConfigStatus(process.env.ADMIN_PASSCODE);
    const session = adminSessionManager.verifyBearerHeader(req.headers.authorization);
    res.status(200).json({
      ok: true,
      configured: config.configured,
      mode: config.mode,
      authenticated: Boolean(session),
      adminEmail: ADMIN_OWNER_EMAIL,
    });
  });

  app.post('/api/admin/claim', (req, res) => {
    const body = (req.body ?? {}) as { password?: unknown; email?: unknown };
    const password = typeof body.password === 'string' ? body.password : '';
    const claimed = moderationStore.claimAdminPasscode(password, process.env.ADMIN_PASSCODE);
    if (!claimed.ok) {
      res.status(claimed.status).json({ ok: false, error: claimed.error });
      return;
    }
    const session = adminSessionManager.createSession(ADMIN_OWNER_EMAIL);
    res.status(201).json({ ok: true, token: session.token, adminEmail: ADMIN_OWNER_EMAIL });
  });

  app.post('/api/admin/login', (req, res) => {
    const body = (req.body ?? {}) as { email?: unknown; password?: unknown };
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (email && email !== ADMIN_OWNER_EMAIL.toLowerCase()) {
      res.status(403).json({ ok: false, error: 'Unauthorized administrator account.' });
      return;
    }
    if (!moderationStore.verifyAdminPasscode(password, process.env.ADMIN_PASSCODE)) {
      res.status(401).json({ ok: false, error: 'Invalid administrator password.' });
      return;
    }
    const session = adminSessionManager.createSession(ADMIN_OWNER_EMAIL);
    res.status(200).json({ ok: true, token: session.token, adminEmail: ADMIN_OWNER_EMAIL });
  });

  app.post('/api/admin/logout', (req, res) => {
    adminSessionManager.revokeBearerHeader(req.headers.authorization);
    res.status(200).json({ ok: true });
  });

  app.get('/api/admin/queue', requireAdminAuth, (req, res) => {
    const rawStatus = typeof req.query.status === 'string' ? req.query.status : 'pending';
    const statusFilter: ModerationStatus | 'all' =
      rawStatus === 'approved' || rawStatus === 'rejected' || rawStatus === 'all'
        ? rawStatus
        : 'pending';
    res.status(200).json({
      ok: true,
      ...moderationStore.getAdminDashboardData(statusFilter),
    });
  });

  app.post('/api/admin/listings/:id/approve', requireAdminAuth, (req, res) => {
    const approved = moderationStore.approveListing(req.params.id);
    if (!approved) {
      res.status(404).json({ ok: false, error: 'Listing not found.' });
      return;
    }
    if (approved.ownerEmail) {
      void sendListingModerationEmailViaGmail({
        to: approved.ownerEmail,
        ownerName: approved.contact?.contactName || approved.ownerName,
        listingTitle: approved.titleAr || approved.titleFr,
        status: 'approved',
        lang: 'ar',
      });
    }
    res.status(200).json({ ok: true, listing: approved });
  });

  app.post('/api/admin/listings/:id/reject', requireAdminAuth, (req, res) => {
    const body = (req.body ?? {}) as { reason?: unknown };
    const reason = typeof body.reason === 'string' ? body.reason : '';
    const result = moderationStore.rejectListing(req.params.id, reason);
    if (!result.ok) {
      res.status(result.status).json({ ok: false, error: result.error });
      return;
    }
    if (result.listing.ownerEmail) {
      void sendListingModerationEmailViaGmail({
        to: result.listing.ownerEmail,
        ownerName: result.listing.contact?.contactName || result.listing.ownerName,
        listingTitle: result.listing.titleAr || result.listing.titleFr,
        status: 'rejected',
        reason,
        lang: 'ar',
      });
    }
    res.status(200).json({ ok: true, listing: result.listing });
  });

  app.post('/api/admin/notify-listing-status', requireAdminAuth, async (req, res) => {
    const body = (req.body ?? {}) as {
      to?: unknown;
      ownerName?: unknown;
      listingTitle?: unknown;
      status?: unknown;
      reason?: unknown;
      lang?: unknown;
    };
    const to = typeof body.to === 'string' ? body.to : '';
    const ownerName = typeof body.ownerName === 'string' ? body.ownerName.slice(0, 100) : '';
    const listingTitle =
      typeof body.listingTitle === 'string' ? body.listingTitle.slice(0, 160) : '';
    const status = body.status === 'rejected' ? 'rejected' : 'approved';
    const reason = typeof body.reason === 'string' ? body.reason.slice(0, 500) : '';
    const lang: 'ar' | 'fr' = body.lang === 'fr' ? 'fr' : 'ar';

    if (!isValidEmailAddress(to)) {
      res.status(400).json({ ok: false, error: 'Invalid recipient email.' });
      return;
    }

    const emailRes = await sendListingModerationEmailViaGmail({
      to,
      ownerName,
      listingTitle,
      status,
      reason,
      lang,
    });
    res.status(200).json({ ok: true, emailSent: emailRes.ok });
  });

  app.delete('/api/admin/listings/:id', requireAdminAuth, (req, res) => {
    const body = (req.body ?? {}) as { blockUser?: unknown; reason?: unknown };
    const blockUser = body.blockUser !== false;
    const reason = typeof body.reason === 'string' ? body.reason : undefined;
    const result = moderationStore.deleteAndBanListing(req.params.id, { blockUser, reason });
    if (!result.ok) {
      res.status(result.status).json({ ok: false, error: result.error });
      return;
    }
    if (result.deletedMediaUrls.length > 0) {
      void deleteCloudinaryAssetsByUrls(result.deletedMediaUrls);
    }
    res.status(200).json(result);
  });

  app.post('/api/admin/cloudinary/destroy', requireAdminAuth, async (req, res) => {
    const body = (req.body ?? {}) as { urls?: unknown };
    const urls = Array.isArray(body.urls)
      ? body.urls.filter((u): u is string => typeof u === 'string').slice(0, 20)
      : [];
    const deleted = await deleteCloudinaryAssetsByUrls(urls);
    res.status(200).json({ ok: true, deleted });
  });

  app.post('/api/admin/unblock-user', requireAdminAuth, (req, res) => {
    const body = (req.body ?? {}) as { email?: unknown };
    const email = typeof body.email === 'string' ? body.email : '';
    const removed = moderationStore.unblockUser(email);
    res.status(200).json({ ok: true, removed });
  });

  app.post('/api/auth/send-verification-code', async (req, res) => {
    const body = (req.body ?? {}) as {
      email?: unknown;
      name?: unknown;
      lang?: unknown;
      purpose?: unknown;
    };

    const lang: 'ar' | 'fr' = body.lang === 'fr' ? 'fr' : 'ar';
    const purpose: 'register' | 'reset' = body.purpose === 'reset' ? 'reset' : 'register';
    const rawEmail = typeof body.email === 'string' ? body.email : '';
    const name = typeof body.name === 'string' ? body.name.slice(0, 120) : '';

    if (!isValidEmailAddress(rawEmail)) {
      res.status(400).json({ ok: false, error: getLocalizedError(lang, 'invalidEmail') });
      return;
    }

    const email = normalizeEmail(rawEmail);
    const code = generateSixDigitCode();

    const emailResult = await sendVerificationEmailViaGmail({
      to: email,
      name,
      code,
      lang,
      purpose,
    });

    if (!emailResult.ok) {
      verificationStore.deleteCode(email);
      const errorMessage =
        emailResult.errorCode === 'missing_credentials'
          ? getLocalizedError(lang, 'missingCredentials')
          : getLocalizedError(lang, 'sendFailed');
      res.status(emailResult.status).json({
        ok: false,
        errorCode: emailResult.errorCode,
        error: errorMessage,
      });
      return;
    }

    verificationStore.setCode(email, code);
    res.status(200).json({
      ok: true,
      expiresInMinutes: 10,
      email,
    });
  });

  app.post('/api/auth/verify-email-code', (req, res) => {
    const body = (req.body ?? {}) as {
      email?: unknown;
      code?: unknown;
      lang?: unknown;
    };

    const lang: 'ar' | 'fr' = body.lang === 'fr' ? 'fr' : 'ar';
    const rawEmail = typeof body.email === 'string' ? body.email : '';
    const rawCode = typeof body.code === 'string' ? body.code : '';

    const result = verificationStore.verifyCode(rawEmail, rawCode);
    if (!result.ok) {
      const status = result.reason === 'too_many_attempts' ? 429 : 400;
      const keyMap = {
        invalid_email: 'invalidEmail',
        invalid_format: 'invalidFormat',
        not_found: 'notFound',
        expired: 'expired',
        too_many_attempts: 'tooManyAttempts',
        mismatch: 'mismatch',
      } as const;
      res.status(status).json({
        ok: false,
        reason: result.reason,
        error: getLocalizedError(lang, keyMap[result.reason]),
      });
      return;
    }

    res.status(200).json({
      ok: true,
      verified: true,
      email: result.email,
    });
  });

  return app;
}

async function startServer() {
  const app = createApp();
  const port = Number(process.env.PORT || 3000);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`IFRI server running on http://0.0.0.0:${port}`);
  });
}

startServer();
