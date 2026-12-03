import { DEMO_USERS } from '../data/errachidia';
import { Inquiry, Language, Listing, MediaItem, User } from '../types/housing';
import { validateMediaFileMeta } from '../utils/listings';

export const INTEGRATION_CONFIG = {
  mode: 'production-moderation' as 'demo-local' | 'production-moderation',
  databaseProvider: 'Firebase Firestore + Server Moderation API (/api/listings, /api/admin)',
  mediaUploadProvider: 'Cloudinary Cloud Storage (/api/media/upload -> https://res.cloudinary.com/...)',
  mapsProvider: 'Google Maps Platform (@vis.gl/react-google-maps)',
};

const STORAGE_KEYS = {
  LISTINGS: 'ifri_errachidia_listings_v2',
  INQUIRIES: 'ifri_errachidia_inquiries_v2',
  USERS: 'ifri_errachidia_users_v2',
  CURRENT_USER: 'ifri_errachidia_current_user_v2',
  FAVORITES: 'ifri_errachidia_favorites_v2',
  LANGUAGE: 'ifri_errachidia_lang_v1',
};

function safeRead<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

const LEGACY_SEED_LISTING_IDS = new Set([
  'ifri-101',
  'ifri-102',
  'ifri-103',
  'ifri-104',
  'ifri-105',
  'ifri-106',
]);

// Local legacy reader kept only to clear stale unmoderated local records
export function loadListings(): Listing[] {
  const saved = safeRead<Listing[] | null>(STORAGE_KEYS.LISTINGS, null);
  if (saved && Array.isArray(saved)) {
    return saved.filter(
      (item) =>
        item.city === 'Errachidia' &&
        item.status === 'approved' &&
        !LEGACY_SEED_LISTING_IDS.has(item.id)
    );
  }
  return [];
}

export function persistListings(listings: Listing[]): void {
  safeWrite(
    STORAGE_KEYS.LISTINGS,
    listings.filter((l) => l.status === 'approved')
  );
}

// ---- Server-Backed Listings & Moderation Hooks ----

export async function fetchPublicListings(): Promise<Listing[]> {
  try {
    const res = await fetch('/api/listings');
    if (!res.ok) return [];
    const data = (await res.json()) as { ok?: boolean; listings?: Listing[] };
    return Array.isArray(data.listings)
      ? data.listings.filter((l) => l.status === 'approved' && l.city === 'Errachidia')
      : [];
  } catch {
    return [];
  }
}

export async function fetchOwnerListings(
  ownerId: string,
  ownerEmail?: string
): Promise<{ listings: Listing[]; blocked: boolean }> {
  try {
    const params = new URLSearchParams({ ownerId });
    if (ownerEmail) params.set('ownerEmail', ownerEmail);
    const res = await fetch(`/api/my-listings?${params.toString()}`);
    if (!res.ok) return { listings: [], blocked: false };
    const data = (await res.json()) as {
      ok?: boolean;
      listings?: Listing[];
      blocked?: boolean;
    };
    return {
      listings: Array.isArray(data.listings) ? data.listings : [],
      blocked: Boolean(data.blocked),
    };
  } catch {
    return { listings: [], blocked: false };
  }
}

export async function createListingOnServer(
  listing: Omit<Listing, 'status' | 'rejectionReason' | 'reportsCount' | 'createdAt' | 'moderatedAt'>
): Promise<{ ok: true; listing: Listing } | { ok: false; errorCode?: string; error: string }> {
  try {
    const res = await fetch('/api/listings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(listing),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      listing?: Listing;
      errorCode?: string;
      error?: string;
    };
    if (!res.ok || !data.ok || !data.listing) {
      return {
        ok: false,
        errorCode: data.errorCode,
        error: data.error || 'Failed to submit listing.',
      };
    }
    return { ok: true, listing: data.listing };
  } catch {
    return { ok: false, error: 'Network error while submitting listing.' };
  }
}

export async function updateListingOnServer(
  id: string,
  ownerId: string,
  ownerEmail: string | undefined,
  patch: Partial<Listing>
): Promise<{ ok: true; listing: Listing } | { ok: false; errorCode?: string; error: string }> {
  try {
    const res = await fetch(`/api/listings/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...patch, ownerId, ownerEmail }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      listing?: Listing;
      errorCode?: string;
      error?: string;
    };
    if (!res.ok || !data.ok || !data.listing) {
      return {
        ok: false,
        errorCode: data.errorCode,
        error: data.error || 'Failed to update listing.',
      };
    }
    return { ok: true, listing: data.listing };
  } catch {
    return { ok: false, error: 'Network error while updating listing.' };
  }
}

export async function deleteListingOnServer(
  id: string,
  ownerId: string,
  ownerEmail?: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const params = new URLSearchParams({ ownerId });
    if (ownerEmail) params.set('ownerEmail', ownerEmail);
    const res = await fetch(
      `/api/listings/${encodeURIComponent(id)}?${params.toString()}`,
      { method: 'DELETE' }
    );
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
    return { ok: Boolean(res.ok && data.ok), error: data.error };
  } catch {
    return { ok: false, error: 'Network error while deleting listing.' };
  }
}

export async function reportListingOnServer(
  id: string,
  reason: string,
  reporterEmail?: string
): Promise<{
  ok: boolean;
  revertedToPending?: boolean;
  reportsCount?: number;
  error?: string;
}> {
  try {
    const res = await fetch(`/api/listings/${encodeURIComponent(id)}/report`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason, reporterEmail }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      revertedToPending?: boolean;
      reportsCount?: number;
      error?: string;
    };
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Could not submit report.' };
    }
    return {
      ok: true,
      revertedToPending: data.revertedToPending,
      reportsCount: data.reportsCount,
    };
  } catch {
    return { ok: false, error: 'Network error while reporting listing.' };
  }
}

export async function checkUserBlockedOnServer(
  email?: string,
  userId?: string
): Promise<boolean> {
  try {
    const res = await fetch('/api/auth/check-status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, userId }),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { ok?: boolean; blocked?: boolean };
    return Boolean(data.blocked);
  } catch {
    return false;
  }
}

// ---- Strict Validated Server Media Uploads ----

export async function uploadValidatedImageFiles(
  files: FileList,
  user: User | null,
  lang: Language
): Promise<{ urls: string[]; errors: string[] }> {
  const urls: string[] = [];
  const errors: string[] = [];

  for (const file of Array.from(files)) {
    const clientError = validateMediaFileMeta(file, 'image', lang);
    if (clientError) {
      errors.push(clientError);
      continue;
    }

    try {
      const headers: Record<string, string> = {
        'Content-Type': file.type,
      };
      if (user?.id) headers['X-Owner-Id'] = user.id;
      if (user?.email) headers['X-Owner-Email'] = user.email;

      const res = await fetch('/api/media/upload', {
        method: 'POST',
        headers,
        body: file,
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        url?: string;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.url) {
        errors.push(data.error || file.name);
        continue;
      }
      urls.push(data.url);
    } catch {
      errors.push(
        lang === 'ar'
          ? `فشل رفع الصورة "${file.name}".`
          : `Échec de l’envoi de l’image « ${file.name} ».`
      );
    }
  }

  return { urls, errors };
}

export async function uploadValidatedVideoFiles(
  files: FileList,
  user: User | null,
  lang: Language
): Promise<{ items: MediaItem[]; errors: string[] }> {
  const items: MediaItem[] = [];
  const errors: string[] = [];

  for (const [idx, file] of Array.from(files).entries()) {
    const clientError = validateMediaFileMeta(file, 'video', lang);
    if (clientError) {
      errors.push(clientError);
      continue;
    }

    try {
      const headers: Record<string, string> = {
        'Content-Type': file.type,
      };
      if (user?.id) headers['X-Owner-Id'] = user.id;
      if (user?.email) headers['X-Owner-Email'] = user.email;

      const res = await fetch('/api/media/upload', {
        method: 'POST',
        headers,
        body: file,
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        url?: string;
        mimeType?: string;
        sizeBytes?: number;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.url) {
        errors.push(data.error || file.name);
        continue;
      }
      items.push({
        id: `vid-upload-${Date.now()}-${idx}`,
        type: 'video',
        url: data.url,
        captionAr: file.name,
        captionFr: file.name,
        mimeType: data.mimeType,
        sizeBytes: data.sizeBytes,
      });
    } catch {
      errors.push(
        lang === 'ar'
          ? `فشل رفع الفيديو "${file.name}".`
          : `Échec de l’envoi de la vidéo « ${file.name} ».`
      );
    }
  }

  return { items, errors };
}

// 2. Database Hook: Inquiries
export function loadInquiries(): Inquiry[] {
  const saved = safeRead<Inquiry[]>(STORAGE_KEYS.INQUIRIES, []);
  if (!Array.isArray(saved)) return [];
  return saved.filter(
    (inq) => inq.id !== 'inq-1' && !LEGACY_SEED_LISTING_IDS.has(inq.listingId)
  );
}

export function persistInquiries(inquiries: Inquiry[]): void {
  safeWrite(STORAGE_KEYS.INQUIRIES, inquiries);
}

// 3. Database / Auth Hook: Users & Active Session
export function loadUsers(): User[] {
  return safeRead<User[]>(STORAGE_KEYS.USERS, DEMO_USERS);
}

export function persistUsers(users: User[]): void {
  safeWrite(STORAGE_KEYS.USERS, users);
}

export function loadCurrentUser(): User | null {
  return safeRead<User | null>(STORAGE_KEYS.CURRENT_USER, null);
}

export function persistCurrentUser(user: User | null): void {
  safeWrite(STORAGE_KEYS.CURRENT_USER, user);
}

// 4. Favorites Hook
export function loadFavorites(): string[] {
  const saved = safeRead<string[]>(STORAGE_KEYS.FAVORITES, []);
  if (!Array.isArray(saved)) return [];
  return saved.filter((id) => !LEGACY_SEED_LISTING_IDS.has(id));
}

export function persistFavorites(ids: string[]): void {
  safeWrite(STORAGE_KEYS.FAVORITES, ids);
}

// 5. Language Hook
export function loadLanguage(): Language {
  const saved = safeRead<string | null>(STORAGE_KEYS.LANGUAGE, null);
  return saved === 'fr' ? 'fr' : 'ar';
}

export function persistLanguage(lang: Language): void {
  safeWrite(STORAGE_KEYS.LANGUAGE, lang);
}
