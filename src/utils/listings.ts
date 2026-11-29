import { ERRACHIDIA_BOUNDS, ERRACHIDIA_DISTRICTS, DistrictMeta } from '../data/errachidia';
import {
  AmenityId,
  Coordinates,
  DistrictId,
  Language,
  Listing,
  PageView,
  PropertyType,
  SearchFilters,
  User,
  UserRole,
} from '../types/housing';

export const DEFAULT_FILTERS: SearchFilters = {
  query: '',
  district: 'all',
  propertyType: 'all',
  minPrice: '',
  maxPrice: '',
  minRooms: '',
  amenities: [],
  sortBy: 'newest',
};

export function getDistrictMeta(districtId: DistrictId): DistrictMeta {
  return (
    ERRACHIDIA_DISTRICTS.find((d) => d.id === districtId) ?? ERRACHIDIA_DISTRICTS[0]
  );
}

export function getDistrictLabel(districtId: DistrictId, lang: Language): string {
  const d = getDistrictMeta(districtId);
  return lang === 'ar' ? d.nameAr : d.nameFr;
}

export function getLocalizedListingText(listing: Listing, lang: Language) {
  const title =
    lang === 'ar'
      ? listing.titleAr || listing.titleFr
      : listing.titleFr || listing.titleAr;
  const description =
    lang === 'ar'
      ? listing.descriptionAr || listing.descriptionFr
      : listing.descriptionFr || listing.descriptionAr;
  const address =
    lang === 'ar'
      ? listing.addressAr || listing.addressFr
      : listing.addressFr || listing.addressAr;
  return { title, description, address };
}

export function formatPriceMAD(price: number, lang: Language): string {
  const formatted = new Intl.NumberFormat(lang === 'ar' ? 'fr-MA' : 'fr-MA').format(
    Math.round(price)
  );
  return lang === 'ar' ? `${formatted} درهم` : `${formatted} MAD`;
}

export function isErrachidiaListing(listing: Pick<Listing, 'city'>): boolean {
  return listing.city === 'Errachidia';
}

export function isPublicApprovedListing(listing: Pick<Listing, 'city' | 'status'>): boolean {
  return listing.city === 'Errachidia' && listing.status === 'approved';
}

export function filterPublicApprovedListings(listings: Listing[]): Listing[] {
  return listings.filter(isPublicApprovedListing);
}

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_VIDEO_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB
export const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
export const ALLOWED_VIDEO_MIME_TYPES = new Set(['video/mp4']);

export function validateMediaFileMeta(
  file: { name: string; type: string; size: number },
  kind: 'image' | 'video',
  lang: Language
): string | null {
  const lowerName = file.name.trim().toLowerCase();
  const mime = file.type.trim().toLowerCase();

  if (kind === 'image') {
    const validExt = /\.(jpe?g|png|webp)$/.test(lowerName);
    const validMime = ALLOWED_IMAGE_MIME_TYPES.has(mime);
    if (!validExt || !validMime) {
      return lang === 'ar'
        ? `صيغة الصورة "${file.name}" غير مدعومة. يُسمح فقط بملفات JPG و PNG و WEBP.`
        : `Format d’image non autorisé pour « ${file.name} ». Seuls JPG, PNG et WEBP sont acceptés.`;
    }
    if (file.size <= 0 || file.size > MAX_IMAGE_SIZE_BYTES) {
      return lang === 'ar'
        ? `حجم الصورة "${file.name}" يتجاوز الحد الأقصى المسموح (5 ميغابايت).`
        : `La taille de l’image « ${file.name} » dépasse la limite autorisée (5 Mo).`;
    }
    return null;
  }

  const validExt = /\.mp4$/.test(lowerName);
  const validMime = ALLOWED_VIDEO_MIME_TYPES.has(mime);
  if (!validExt || !validMime) {
    return lang === 'ar'
      ? `صيغة الفيديو "${file.name}" غير مدعومة. يُسمح فقط بملفات MP4.`
      : `Format vidéo non autorisé pour « ${file.name} ». Seul le format MP4 est accepté.`;
  }
  if (file.size <= 0 || file.size > MAX_VIDEO_SIZE_BYTES) {
    return lang === 'ar'
      ? `حجم الفيديو "${file.name}" يتجاوز الحد الأقصى المسموح (25 ميغابايت).`
      : `La taille de la vidéo « ${file.name} » dépasse la limite autorisée (25 Mo).`;
  }
  return null;
}

export function filterAndSortListings(
  listings: Listing[],
  filters: SearchFilters
): Listing[] {
  const queryNorm = filters.query.trim().toLowerCase();
  const minPrice = filters.minPrice !== '' ? Number(filters.minPrice) : null;
  const maxPrice = filters.maxPrice !== '' ? Number(filters.maxPrice) : null;
  const minRooms = filters.minRooms !== '' ? Number(filters.minRooms) : null;

  const filtered = listings.filter((item) => {
    // Strictly show approved Errachidia properties only
    if (!isPublicApprovedListing(item)) return false;

    if (filters.district !== 'all' && item.district !== filters.district) {
      return false;
    }
    if (filters.propertyType !== 'all' && item.propertyType !== filters.propertyType) {
      return false;
    }
    if (minPrice !== null && !Number.isNaN(minPrice) && item.priceMAD < minPrice) {
      return false;
    }
    if (maxPrice !== null && !Number.isNaN(maxPrice) && item.priceMAD > maxPrice) {
      return false;
    }
    if (minRooms !== null && !Number.isNaN(minRooms) && item.rooms < minRooms) {
      return false;
    }
    if (filters.amenities.length > 0) {
      const hasAll = filters.amenities.every((am) => item.amenities.includes(am));
      if (!hasAll) return false;
    }
    if (queryNorm.length > 0) {
      const districtMeta = getDistrictMeta(item.district);
      const searchable = [
        item.titleAr,
        item.titleFr,
        item.descriptionAr,
        item.descriptionFr,
        item.addressAr,
        item.addressFr,
        districtMeta.nameAr,
        districtMeta.nameFr,
      ]
        .join(' ')
        .toLowerCase();
      if (!searchable.includes(queryNorm)) return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    if (filters.sortBy === 'price_asc') return a.priceMAD - b.priceMAD;
    if (filters.sortBy === 'price_desc') return b.priceMAD - a.priceMAD;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

export interface ListingDraftInput {
  titleAr: string;
  titleFr: string;
  descriptionAr: string;
  descriptionFr: string;
  priceMAD: string;
  rooms: string;
  propertyType: PropertyType | '';
  district: DistrictId | '';
  addressAr: string;
  addressFr: string;
  amenities: AmenityId[];
  contactName: string;
  phone: string;
  whatsapp: string;
  email: string;
  sharePhone: boolean;
  shareWhatsapp: boolean;
  shareEmail: boolean;
  coordinates: Coordinates | null;
  legalConfirmed?: boolean;
}

export function validateListingDraft(
  draft: ListingDraftInput,
  lang: Language
): string[] {
  const errors: string[] = [];
  const hasTitle = draft.titleAr.trim().length >= 4 || draft.titleFr.trim().length >= 4;
  if (!hasTitle) {
    errors.push(
      lang === 'ar'
        ? 'أدخل عنوان الإعلان (4 أحرف على الأقل).'
        : 'Veuillez saisir un titre d’annonce (au moins 4 caractères).'
    );
  }
  const hasDesc =
    draft.descriptionAr.trim().length >= 10 || draft.descriptionFr.trim().length >= 10;
  if (!hasDesc) {
    errors.push(
      lang === 'ar'
        ? 'أدخل وصفًا واضحًا للسكن (10 أحرف على الأقل).'
        : 'Veuillez saisir une description complète (au moins 10 caractères).'
    );
  }
  const priceNum = Number(draft.priceMAD);
  if (!draft.priceMAD || Number.isNaN(priceNum) || priceNum <= 0) {
    errors.push(
      lang === 'ar'
        ? 'حدد سعرًا شهريًا صحيحًا بالدرهم.'
        : 'Veuillez indiquer un loyer mensuel valide en MAD.'
    );
  }
  const roomsNum = Number(draft.rooms);
  if (!draft.rooms || Number.isNaN(roomsNum) || roomsNum < 1) {
    errors.push(
      lang === 'ar'
        ? 'حدد عدد الغرف (1 على الأقل).'
        : 'Veuillez indiquer le nombre de pièces (1 minimum).'
    );
  }
  if (!draft.propertyType) {
    errors.push(
      lang === 'ar' ? 'اختر نوع السكن.' : 'Veuillez sélectionner le type de logement.'
    );
  }
  if (!draft.district) {
    errors.push(
      lang === 'ar'
        ? 'اختر الحي أو المنطقة داخل مدينة الرشيدية.'
        : 'Veuillez choisir le quartier à Errachidia.'
    );
  }
  if (draft.addressAr.trim().length < 3 && draft.addressFr.trim().length < 3) {
    errors.push(
      lang === 'ar'
        ? 'أدخل العنوان أو وصف الموقع داخل الحي.'
        : 'Veuillez préciser l’adresse ou un repère de localisation.'
    );
  }
  if (!draft.contactName.trim()) {
    errors.push(
      lang === 'ar' ? 'أدخل اسم المعلن للتواصل.' : 'Veuillez saisir le nom du contact.'
    );
  }
  const hasAnySharedMethod =
    (draft.sharePhone && draft.phone.trim().length >= 6) ||
    (draft.shareWhatsapp && draft.whatsapp.trim().length >= 6) ||
    (draft.shareEmail && draft.email.trim().includes('@'));
  if (!hasAnySharedMethod) {
    errors.push(
      lang === 'ar'
        ? 'أدخل وسيلة تواصل واحدة صالحة على الأقل (هاتف، واتساب، أو بريد) وفعل مشاركتها.'
        : 'Veuillez fournir et activer au moins un moyen de contact valide (téléphone, WhatsApp ou e-mail).'
    );
  }
  if (!draft.legalConfirmed) {
    errors.push(
      lang === 'ar'
        ? 'يجب الموافقة على التعهد القانوني قبل إرسال الإعلان للمراجعة.'
        : 'Vous devez cocher la confirmation de conformité avant de soumettre l’annonce.'
    );
  }
  return errors;
}

export function isValidErrachidiaCoordinates(lat: number, lng: number): boolean {
  return (
    lat >= ERRACHIDIA_BOUNDS.minLat &&
    lat <= ERRACHIDIA_BOUNDS.maxLat &&
    lng >= ERRACHIDIA_BOUNDS.minLng &&
    lng <= ERRACHIDIA_BOUNDS.maxLng
  );
}

// Convert Errachidia lat/lng to SVG (1000 x 600)
export function coordsToMapPoint(lat: number, lng: number): { x: number; y: number } {
  const { minLat, maxLat, minLng, maxLng } = ERRACHIDIA_BOUNDS;
  const clampedLat = Math.min(maxLat, Math.max(minLat, lat));
  const clampedLng = Math.min(maxLng, Math.max(minLng, lng));

  const x = ((clampedLng - minLng) / (maxLng - minLng)) * 840 + 80;
  const y = ((maxLat - clampedLat) / (maxLat - minLat)) * 460 + 70;
  return { x: Math.round(x), y: Math.round(y) };
}

// Convert SVG (1000 x 600) click back to Errachidia lat/lng
export function mapPointToCoords(x: number, y: number): Coordinates {
  const { minLat, maxLat, minLng, maxLng } = ERRACHIDIA_BOUNDS;
  const normX = Math.min(1, Math.max(0, (x - 80) / 840));
  const normY = Math.min(1, Math.max(0, (y - 70) / 460));
  const lng = minLng + normX * (maxLng - minLng);
  const lat = maxLat - normY * (maxLat - minLat);
  return {
    lat: Number(lat.toFixed(5)),
    lng: Number(lng.toFixed(5)),
  };
}

export function findNearestDistrict(lat: number, lng: number): DistrictId {
  let closest = ERRACHIDIA_DISTRICTS[0];
  let bestDist = Number.POSITIVE_INFINITY;
  for (const d of ERRACHIDIA_DISTRICTS) {
    const dist = Math.hypot(d.lat - lat, d.lng - lng);
    if (dist < bestDist) {
      bestDist = dist;
      closest = d;
    }
  }
  return closest.id;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function validateRegistrationInput(
  input: {
    name: string;
    email: string;
    phone: string;
    password: string;
    existingEmails: string[];
  },
  lang: Language
): string | null {
  if (!input.name.trim() || !input.email.trim() || !input.phone.trim() || !input.password.trim()) {
    return lang === 'ar'
      ? 'يرجى تعبئة جميع الحقول المطلوبة وربط الحساب ببريد إلكتروني.'
      : 'Veuillez remplir tous les champs requis et lier le compte à un e-mail.';
  }
  if (!isValidEmail(input.email)) {
    return lang === 'ar'
      ? 'يرجى إدخال بريد إلكتروني صحيح.'
      : 'Veuillez saisir une adresse e-mail valide.';
  }
  const normalized = input.email.trim().toLowerCase();
  if (input.existingEmails.some((e) => e.trim().toLowerCase() === normalized)) {
    return lang === 'ar'
      ? 'هذا البريد الإلكتروني مسجل مسبقًا، يرجى تسجيل الدخول به.'
      : 'Cet e-mail est déjà enregistré, veuillez vous connecter.';
  }
  if (input.password.length < 6) {
    return lang === 'ar'
      ? 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.'
      : 'Le mot de passe doit contenir au moins 6 caractères.';
  }
  return null;
}

export function getVisibleSpaces(
  user: Pick<User, 'role'> | null,
  currentPage: PageView,
  preferredRole?: UserRole | null
): { showStudentSpace: boolean; showLandlordSpace: boolean } {
  if (user) {
    return {
      showStudentSpace: user.role === 'student',
      showLandlordSpace: user.role === 'landlord',
    };
  }
  if (currentPage === 'student-dashboard') {
    return { showStudentSpace: true, showLandlordSpace: false };
  }
  if (currentPage === 'landlord-dashboard') {
    return { showStudentSpace: false, showLandlordSpace: true };
  }
  if (
    (currentPage === 'login' ||
      currentPage === 'register' ||
      currentPage === 'forgot-password') &&
    preferredRole
  ) {
    return {
      showStudentSpace: preferredRole === 'student',
      showLandlordSpace: preferredRole === 'landlord',
    };
  }
  return { showStudentSpace: true, showLandlordSpace: true };
}

export async function hashUserPassword(email: string, password: string): Promise<string> {
  const normalized = `${email.trim().toLowerCase()}:${password}`;
  const data = new TextEncoder().encode(normalized);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

