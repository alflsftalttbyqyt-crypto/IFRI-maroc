import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  BlockedUserRecord,
  Listing,
  ListingReport,
  MediaItem,
  ModerationStatus,
} from '../src/types/housing.ts';

export const SERVER_MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
export const SERVER_MAX_VIDEO_BYTES = 25 * 1024 * 1024; // 25 MB
export const REPORT_REVERT_THRESHOLD = 3;

interface AdminCredentialRecord {
  salt: string;
  hash: string;
  claimedAt: string;
}

interface ModerationDbState {
  listings: Listing[];
  reports: ListingReport[];
  blockedUsers: BlockedUserRecord[];
  adminCredential: AdminCredentialRecord | null;
}

const DEFAULT_DB_STATE: ModerationDbState = {
  listings: [],
  reports: [],
  blockedUsers: [],
  adminCredential: null,
};

const SAFE_UPLOAD_FILENAME_REGEX = /^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp|mp4)$/;

export function detectValidMediaBuffer(
  buffer: Buffer,
  contentTypeHeader: string
):
  | { ok: true; kind: 'image' | 'video'; ext: 'jpg' | 'png' | 'webp' | 'mp4'; mimeType: string }
  | { ok: false; status: number; error: string } {
  const mime = contentTypeHeader.split(';')[0].trim().toLowerCase();

  if (!buffer || buffer.length === 0) {
    return { ok: false, status: 400, error: 'Empty media payload.' };
  }

  // JPEG: FF D8 FF
  if (mime === 'image/jpeg' || mime === 'image/jpg') {
    if (buffer.length > SERVER_MAX_IMAGE_BYTES) {
      return { ok: false, status: 413, error: 'Image exceeds 5 MB limit.' };
    }
    if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
      return { ok: true, kind: 'image', ext: 'jpg', mimeType: 'image/jpeg' };
    }
    return { ok: false, status: 400, error: 'Invalid JPEG file signature.' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (mime === 'image/png') {
    if (buffer.length > SERVER_MAX_IMAGE_BYTES) {
      return { ok: false, status: 413, error: 'Image exceeds 5 MB limit.' };
    }
    if (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    ) {
      return { ok: true, kind: 'image', ext: 'png', mimeType: 'image/png' };
    }
    return { ok: false, status: 400, error: 'Invalid PNG file signature.' };
  }

  // WEBP: RIFF....WEBP
  if (mime === 'image/webp') {
    if (buffer.length > SERVER_MAX_IMAGE_BYTES) {
      return { ok: false, status: 413, error: 'Image exceeds 5 MB limit.' };
    }
    if (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    ) {
      return { ok: true, kind: 'image', ext: 'webp', mimeType: 'image/webp' };
    }
    return { ok: false, status: 400, error: 'Invalid WEBP file signature.' };
  }

  // MP4: ftyp box at offset 4
  if (mime === 'video/mp4') {
    if (buffer.length > SERVER_MAX_VIDEO_BYTES) {
      return { ok: false, status: 413, error: 'Video exceeds 25 MB limit.' };
    }
    if (buffer.length >= 12 && buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
      return { ok: true, kind: 'video', ext: 'mp4', mimeType: 'video/mp4' };
    }
    return { ok: false, status: 400, error: 'Invalid MP4 file signature.' };
  }

  return {
    ok: false,
    status: 415,
    error: 'Unsupported media format. Only JPG, PNG, WEBP images and MP4 videos are allowed.',
  };
}

export function sanitizePublicListing(listing: Listing): Listing {
  const { rejectionReason: _hiddenReason, ownerEmail: _hiddenEmail, ...rest } = listing;
  return rest;
}

export class ModerationStore {
  private readonly dataFilePath: string;
  public readonly uploadsDir: string;
  private state: ModerationDbState;

  constructor(options: { dataFilePath: string; uploadsDir: string }) {
    this.dataFilePath = path.resolve(options.dataFilePath);
    this.uploadsDir = path.resolve(options.uploadsDir);
    fs.mkdirSync(path.dirname(this.dataFilePath), { recursive: true });
    fs.mkdirSync(this.uploadsDir, { recursive: true });
    this.state = this.loadState();
  }

  private loadState(): ModerationDbState {
    try {
      if (!fs.existsSync(this.dataFilePath)) {
        return {
          listings: [],
          reports: [],
          blockedUsers: [],
          adminCredential: null,
        };
      }
      const raw = fs.readFileSync(this.dataFilePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<ModerationDbState>;
      return {
        listings: Array.isArray(parsed.listings) ? parsed.listings : [],
        reports: Array.isArray(parsed.reports) ? parsed.reports : [],
        blockedUsers: Array.isArray(parsed.blockedUsers) ? parsed.blockedUsers : [],
        adminCredential: parsed.adminCredential ?? null,
      };
    } catch {
      return { ...DEFAULT_DB_STATE };
    }
  }

  private persistState(): void {
    const tmpFile = `${this.dataFilePath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(this.state, null, 2), 'utf8');
    fs.renameSync(tmpFile, this.dataFilePath);
  }

  // ---- Media Storage & Confinement ----

  saveMediaFile(
    buffer: Buffer,
    contentType: string
  ):
    | { ok: true; url: string; filename: string; kind: 'image' | 'video'; mimeType: string; sizeBytes: number }
    | { ok: false; status: number; error: string } {
    const check = detectValidMediaBuffer(buffer, contentType);
    if (!check.ok) {
      return check;
    }

    const filename = `ifri_${Date.now()}_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}.${check.ext}`;
    const targetPath = path.resolve(this.uploadsDir, filename);
    if (!targetPath.startsWith(this.uploadsDir + path.sep)) {
      return { ok: false, status: 400, error: 'Invalid storage path.' };
    }

    fs.writeFileSync(targetPath, buffer);
    return {
      ok: true,
      url: `/uploads/${filename}`,
      filename,
      kind: check.kind,
      mimeType: check.mimeType,
      sizeBytes: buffer.length,
    };
  }

  resolveSafeUploadPath(requestedFilename: string): string | null {
    if (!SAFE_UPLOAD_FILENAME_REGEX.test(requestedFilename)) {
      return null;
    }
    const targetPath = path.resolve(this.uploadsDir, requestedFilename);
    if (!targetPath.startsWith(this.uploadsDir + path.sep)) {
      return null;
    }
    return targetPath;
  }

  private removeUnreferencedMediaFiles(urls: string[]): number {
    let deletedCount = 0;
    const stillReferenced = new Set<string>();
    for (const listing of this.state.listings) {
      for (const photoUrl of listing.photos) {
        stillReferenced.add(photoUrl);
      }
      for (const vid of listing.videos) {
        stillReferenced.add(vid.url);
      }
    }

    for (const url of urls) {
      if (!url || stillReferenced.has(url) || !url.startsWith('/uploads/')) {
        continue;
      }
      const filename = url.slice('/uploads/'.length);
      const safePath = this.resolveSafeUploadPath(filename);
      if (safePath && fs.existsSync(safePath)) {
        fs.unlinkSync(safePath);
        deletedCount += 1;
      }
    }
    return deletedCount;
  }

  // ---- Blocked User Helpers ----

  isUserBlocked(email?: string, userId?: string): boolean {
    const normEmail = email?.trim().toLowerCase();
    return this.state.blockedUsers.some((entry) => {
      if (normEmail && entry.email.toLowerCase() === normEmail) return true;
      if (userId && entry.userId && entry.userId === userId) return true;
      return false;
    });
  }

  getBlockedUsers(): BlockedUserRecord[] {
    return [...this.state.blockedUsers];
  }

  unblockUser(email: string): boolean {
    const norm = email.trim().toLowerCase();
    const before = this.state.blockedUsers.length;
    this.state.blockedUsers = this.state.blockedUsers.filter(
      (b) => b.email.toLowerCase() !== norm
    );
    if (this.state.blockedUsers.length !== before) {
      this.persistState();
      return true;
    }
    return false;
  }

  // ---- Listings Visibility & Lifecycle ----

  getPublicApprovedListings(): Listing[] {
    return this.state.listings
      .filter((item) => item.city === 'Errachidia' && item.status === 'approved')
      .map(sanitizePublicListing);
  }

  getPublicListingById(id: string): Listing | null {
    const found = this.state.listings.find(
      (item) => item.id === id && item.city === 'Errachidia' && item.status === 'approved'
    );
    return found ? sanitizePublicListing(found) : null;
  }

  getOwnerListings(ownerId: string, ownerEmail?: string): Listing[] {
    const normEmail = ownerEmail?.trim().toLowerCase();
    return this.state.listings.filter((item) => {
      if (item.ownerId === ownerId) return true;
      if (normEmail && item.ownerEmail && item.ownerEmail.toLowerCase() === normEmail) {
        return true;
      }
      return false;
    });
  }

  createListing(
    payload: Omit<
      Listing,
      'id' | 'status' | 'rejectionReason' | 'reportsCount' | 'createdAt' | 'moderatedAt'
    > & {
      id?: string;
    }
  ):
    | { ok: true; listing: Listing }
    | { ok: false; status: number; errorCode: string; error: string } {
    if (this.isUserBlocked(payload.ownerEmail || payload.contact?.email, payload.ownerId)) {
      return {
        ok: false,
        status: 403,
        errorCode: 'user_blocked',
        error: 'This account has been blocked by the administrator.',
      };
    }

    if (payload.legalConfirmed !== true) {
      return {
        ok: false,
        status: 400,
        errorCode: 'legal_required',
        error: 'Legal compliance confirmation is required before submitting a listing.',
      };
    }

    if (payload.city !== 'Errachidia') {
      return {
        ok: false,
        status: 400,
        errorCode: 'invalid_city',
        error: 'Listings are strictly limited to Errachidia.',
      };
    }

    const sanitizedPhotos = Array.isArray(payload.photos) ? payload.photos.slice(0, 8) : [];
    const sanitizedVideos: MediaItem[] = Array.isArray(payload.videos)
      ? payload.videos.slice(0, 3)
      : [];

    // Always force pending moderation status on newly created listings
    const listing: Listing = {
      ...payload,
      id: payload.id && !this.state.listings.some((l) => l.id === payload.id)
        ? payload.id
        : `ifri-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      city: 'Errachidia',
      photos: sanitizedPhotos,
      videos: sanitizedVideos,
      available: typeof payload.available === 'boolean' ? payload.available : true,
      status: 'pending',
      reportsCount: 0,
      legalConfirmed: true,
      createdAt: new Date().toISOString(),
    };

    this.state.listings = [listing, ...this.state.listings];
    this.persistState();
    return { ok: true, listing };
  }

  updateListingByOwner(
    id: string,
    ownerId: string,
    ownerEmail: string | undefined,
    updatedFields: Partial<Listing>
  ):
    | { ok: true; listing: Listing }
    | { ok: false; status: number; errorCode: string; error: string } {
    const idx = this.state.listings.findIndex((item) => item.id === id);
    if (idx === -1) {
      return { ok: false, status: 404, errorCode: 'not_found', error: 'Listing not found.' };
    }

    const existing = this.state.listings[idx];
    const normEmail = ownerEmail?.trim().toLowerCase();
    const isOwner =
      existing.ownerId === ownerId ||
      (normEmail && existing.ownerEmail?.toLowerCase() === normEmail);
    if (!isOwner) {
      return { ok: false, status: 403, errorCode: 'forbidden', error: 'Not listing owner.' };
    }

    if (this.isUserBlocked(ownerEmail || existing.ownerEmail, ownerId)) {
      return {
        ok: false,
        status: 403,
        errorCode: 'user_blocked',
        error: 'This account has been blocked by the administrator.',
      };
    }

    // Availability-only toggle preserves approved status; content/media changes re-enter moderation
    const keys = Object.keys(updatedFields).filter((k) => updatedFields[k as keyof Listing] !== undefined);
    const isAvailabilityOnlyToggle =
      keys.length === 1 && keys[0] === 'available' && typeof updatedFields.available === 'boolean';

    if (isAvailabilityOnlyToggle) {
      const updated: Listing = {
        ...existing,
        available: updatedFields.available as boolean,
      };
      this.state.listings[idx] = updated;
      this.persistState();
      return { ok: true, listing: updated };
    }

    if (updatedFields.legalConfirmed !== true) {
      return {
        ok: false,
        status: 400,
        errorCode: 'legal_required',
        error: 'Legal compliance confirmation is required.',
      };
    }

    const oldMediaUrls = [
      ...existing.photos,
      ...existing.videos.map((v) => v.url),
    ];

    const updated: Listing = {
      ...existing,
      ...updatedFields,
      id: existing.id,
      ownerId: existing.ownerId,
      city: 'Errachidia',
      status: 'pending',
      rejectionReason: undefined,
      moderatedAt: undefined,
      legalConfirmed: true,
    };

    this.state.listings[idx] = updated;
    this.removeUnreferencedMediaFiles(oldMediaUrls);
    this.persistState();
    return { ok: true, listing: updated };
  }

  deleteListingByOwner(
    id: string,
    ownerId: string,
    ownerEmail?: string
  ): { ok: true; deletedFiles: number } | { ok: false; status: number; error: string } {
    const idx = this.state.listings.findIndex((item) => item.id === id);
    if (idx === -1) {
      return { ok: false, status: 404, error: 'Listing not found.' };
    }
    const existing = this.state.listings[idx];
    const normEmail = ownerEmail?.trim().toLowerCase();
    const isOwner =
      existing.ownerId === ownerId ||
      (normEmail && existing.ownerEmail?.toLowerCase() === normEmail);
    if (!isOwner) {
      return { ok: false, status: 403, error: 'Not listing owner.' };
    }

    const mediaUrls = [...existing.photos, ...existing.videos.map((v) => v.url)];
    this.state.listings.splice(idx, 1);
    this.state.reports = this.state.reports.filter((r) => r.listingId !== id);
    const deletedFiles = this.removeUnreferencedMediaFiles(mediaUrls);
    this.persistState();
    return { ok: true, deletedFiles };
  }

  // ---- Secondary Safety Net: Public Reports ----

  reportListing(
    id: string,
    reason: string,
    reporterEmail?: string
  ):
    | { ok: true; listing: Listing; revertedToPending: boolean; reportsCount: number }
    | { ok: false; status: number; error: string } {
    const idx = this.state.listings.findIndex((item) => item.id === id);
    if (idx === -1) {
      return { ok: false, status: 404, error: 'Listing not found.' };
    }
    const existing = this.state.listings[idx];
    if (existing.status !== 'approved') {
      return { ok: false, status: 400, error: 'Only approved listings can be reported.' };
    }

    const now = new Date().toISOString();
    const nextCount = (existing.reportsCount ?? 0) + 1;
    const revertedToPending = nextCount >= REPORT_REVERT_THRESHOLD;

    const report: ListingReport = {
      id: `rep-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      listingId: id,
      reason: reason.trim().slice(0, 400) || 'Inappropriate or misleading content',
      reporterEmail: reporterEmail?.trim().toLowerCase(),
      createdAt: now,
    };

    const updated: Listing = {
      ...existing,
      reportsCount: nextCount,
      lastReportedAt: now,
      status: revertedToPending ? 'pending' : existing.status,
    };

    this.state.listings[idx] = updated;
    this.state.reports = [report, ...this.state.reports];
    this.persistState();

    return {
      ok: true,
      listing: sanitizePublicListing(updated),
      revertedToPending,
      reportsCount: nextCount,
    };
  }

  // ---- Admin Moderation Actions ----

  getAdminDashboardData(statusFilter?: ModerationStatus | 'all') {
    const listings =
      !statusFilter || statusFilter === 'all'
        ? [...this.state.listings]
        : this.state.listings.filter((l) => l.status === statusFilter);
    return {
      listings,
      reports: [...this.state.reports],
      blockedUsers: [...this.state.blockedUsers],
      counts: {
        pending: this.state.listings.filter((l) => l.status === 'pending').length,
        approved: this.state.listings.filter((l) => l.status === 'approved').length,
        rejected: this.state.listings.filter((l) => l.status === 'rejected').length,
      },
    };
  }

  approveListing(id: string): Listing | null {
    const idx = this.state.listings.findIndex((l) => l.id === id);
    if (idx === -1) return null;
    const updated: Listing = {
      ...this.state.listings[idx],
      status: 'approved',
      rejectionReason: undefined,
      reportsCount: 0,
      moderatedAt: new Date().toISOString(),
    };
    this.state.listings[idx] = updated;
    this.persistState();
    return updated;
  }

  rejectListing(
    id: string,
    reason: string
  ): { ok: true; listing: Listing } | { ok: false; status: number; error: string } {
    const cleanReason = reason.trim().slice(0, 500);
    if (cleanReason.length < 3) {
      return { ok: false, status: 400, error: 'Rejection reason is required.' };
    }
    const idx = this.state.listings.findIndex((l) => l.id === id);
    if (idx === -1) {
      return { ok: false, status: 404, error: 'Listing not found.' };
    }
    const updated: Listing = {
      ...this.state.listings[idx],
      status: 'rejected',
      rejectionReason: cleanReason,
      moderatedAt: new Date().toISOString(),
    };
    this.state.listings[idx] = updated;
    this.persistState();
    return { ok: true, listing: updated };
  }

  deleteAndBanListing(
    id: string,
    options: { blockUser: boolean; reason?: string }
  ):
    | {
        ok: true;
        deletedListingId: string;
        deletedFiles: number;
        deletedMediaUrls: string[];
        blockedEmail: string | null;
      }
    | { ok: false; status: number; error: string } {
    const idx = this.state.listings.findIndex((l) => l.id === id);
    if (idx === -1) {
      return { ok: false, status: 404, error: 'Listing not found.' };
    }

    const existing = this.state.listings[idx];
    const mediaUrls = [...existing.photos, ...existing.videos.map((v) => v.url)];
    const targetEmail = (existing.ownerEmail || existing.contact?.email || '').trim().toLowerCase();

    this.state.listings.splice(idx, 1);
    this.state.reports = this.state.reports.filter((r) => r.listingId !== id);
    const deletedFiles = this.removeUnreferencedMediaFiles(mediaUrls);

    let blockedEmail: string | null = null;
    if (options.blockUser && (targetEmail || existing.ownerId)) {
      const alreadyBlocked = this.isUserBlocked(targetEmail, existing.ownerId);
      if (!alreadyBlocked) {
        this.state.blockedUsers.push({
          email: targetEmail || existing.ownerId,
          userId: existing.ownerId,
          reason: options.reason?.trim().slice(0, 300) || 'Policy violation',
          blockedAt: new Date().toISOString(),
        });
      }
      blockedEmail = targetEmail || existing.ownerId;
    }

    this.persistState();
    return {
      ok: true,
      deletedListingId: id,
      deletedFiles,
      deletedMediaUrls: mediaUrls,
      blockedEmail,
    };
  }

  // ---- Admin Authentication Credentials ----

  getAdminConfigStatus(envPasscode?: string): {
    configured: boolean;
    mode: 'env' | 'claimed' | 'unclaimed';
  } {
    if (envPasscode && envPasscode.trim().length > 0) {
      return { configured: true, mode: 'env' };
    }
    if (this.state.adminCredential) {
      return { configured: true, mode: 'claimed' };
    }
    return { configured: false, mode: 'unclaimed' };
  }

  claimAdminPasscode(
    passcode: string,
    envPasscode?: string
  ): { ok: true } | { ok: false; status: number; error: string } {
    if (envPasscode && envPasscode.trim().length > 0) {
      return {
        ok: false,
        status: 409,
        error: 'Admin passcode is already configured via environment variables.',
      };
    }
    if (this.state.adminCredential) {
      return {
        ok: false,
        status: 409,
        error: 'Admin password has already been claimed.',
      };
    }
    if (passcode.trim().length < 6) {
      return {
        ok: false,
        status: 400,
        error: 'Admin password must be at least 6 characters.',
      };
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(passcode, salt, 64).toString('hex');
    this.state.adminCredential = {
      salt,
      hash,
      claimedAt: new Date().toISOString(),
    };
    this.persistState();
    return { ok: true };
  }

  verifyAdminPasscode(passcode: string, envPasscode?: string): boolean {
    if (!passcode) return false;
    if (envPasscode && envPasscode.trim().length > 0) {
      const a = crypto.createHash('sha256').update(passcode).digest();
      const b = crypto.createHash('sha256').update(envPasscode.trim()).digest();
      return crypto.timingSafeEqual(a, b);
    }
    if (!this.state.adminCredential) {
      return false;
    }
    const derived = crypto.scryptSync(passcode, this.state.adminCredential.salt, 64);
    const stored = Buffer.from(this.state.adminCredential.hash, 'hex');
    if (derived.length !== stored.length) return false;
    return crypto.timingSafeEqual(derived, stored);
  }
}

export class AdminSessionManager {
  private readonly sessions = new Map<string, { email: string; expiresAt: number }>();
  private readonly ttlMs: number;

  constructor(ttlMs = 12 * 60 * 60 * 1000) {
    this.ttlMs = ttlMs;
  }

  createSession(email: string): { token: string; expiresAt: number } {
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = Date.now() + this.ttlMs;
    this.sessions.set(token, { email, expiresAt });
    return { token, expiresAt };
  }

  verifyBearerHeader(authHeader?: string): { email: string } | null {
    if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) return null;
    const session = this.sessions.get(token);
    if (!session) return null;
    if (Date.now() > session.expiresAt) {
      this.sessions.delete(token);
      return null;
    }
    return { email: session.email };
  }

  revokeBearerHeader(authHeader?: string): void {
    if (!authHeader || !authHeader.startsWith('Bearer ')) return;
    const token = authHeader.slice('Bearer '.length).trim();
    if (token) {
      this.sessions.delete(token);
    }
  }
}
