import {
  AmenityId,
  Coordinates,
  DistrictId,
  Listing,
  MediaItem,
  PropertyType,
} from '../types/housing';

// Synchronized verbatim with firebase-blueprint.json schema limits
export const BLUEPRINT_LIMITS = {
  ID_MAX: 128,
  NAME_MAX: 120,
  EMAIL_MAX: 200,
  PHONE_MAX: 40,
  ADDRESS_MAX: 240,
  TITLE_MAX: 160,
  DESC_MAX: 2500,
  HOURS_MAX: 120,
  URL_MAX: 500,
  MAX_AMENITIES: 9,
  MAX_PHOTOS: 8,
  MAX_VIDEOS: 3,
  REJECTION_REASON_MAX: 500,
  REPORT_REASON_MAX: 400,
  INQUIRY_MESSAGE_MAX: 1500,
  MOVE_IN_MAX: 32,
  MIN_LAT: 31.8,
  MAX_LAT: 32.05,
  MIN_LNG: -4.55,
  MAX_LNG: -4.3,
} as const;

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

const ALLOWED_AMENITIES = new Set<AmenityId>([
  'wifi',
  'ac',
  'water_heater',
  'furnished',
  'kitchen',
  'washing_machine',
  'balcony',
  'parking',
  'near_university',
]);

const ALLOWED_DISTRICTS = new Set<DistrictId>([
  'hay_mohammadi',
  'targa_jedida',
  'boutalamine',
  'ain_el_ati',
  'hay_massira',
  'centre_ville',
  'hay_lhabitat',
  'oulad_el_haj',
  'route_meknes',
  'pres_fste',
]);

const ALLOWED_PROPERTY_TYPES = new Set<PropertyType>([
  'studio',
  'room',
  'apartment',
  'house',
  'shared',
]);

export function clampString(value: unknown, maxLength: number, fallback = ''): string {
  const str = typeof value === 'string' ? value.trim() : '';
  const resolved = str.length > 0 ? str : fallback;
  return resolved.slice(0, maxLength);
}

export function sanitizeFirestoreId(rawId: string, prefix = 'id'): string {
  const cleaned = rawId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, BLUEPRINT_LIMITS.ID_MAX);
  if (cleaned.length > 0 && VALID_ID_REGEX.test(cleaned)) {
    return cleaned;
  }
  return `${prefix}-${Date.now()}`;
}

export function clampErrachidiaCoordinates(coords: Partial<Coordinates> | null | undefined): Coordinates {
  const latRaw = typeof coords?.lat === 'number' && Number.isFinite(coords.lat) ? coords.lat : 31.9314;
  const lngRaw = typeof coords?.lng === 'number' && Number.isFinite(coords.lng) ? coords.lng : -4.4266;
  return {
    lat: Number(
      Math.min(BLUEPRINT_LIMITS.MAX_LAT, Math.max(BLUEPRINT_LIMITS.MIN_LAT, latRaw)).toFixed(5)
    ),
    lng: Number(
      Math.min(BLUEPRINT_LIMITS.MAX_LNG, Math.max(BLUEPRINT_LIMITS.MIN_LNG, lngRaw)).toFixed(5)
    ),
  };
}

export interface SanitizedListingCore {
  id: string;
  ownerId: string;
  ownerName: string;
  city: 'Errachidia';
  district: DistrictId;
  addressAr: string;
  addressFr: string;
  titleAr: string;
  titleFr: string;
  descriptionAr: string;
  descriptionFr: string;
  priceMAD: number;
  rooms: number;
  propertyType: PropertyType;
  amenities: AmenityId[];
  photos: string[];
  videos: MediaItem[];
  coordinates: Coordinates;
  contact: Listing['contact'];
  available: boolean;
  status: 'pending';
  reportsCount: number;
  legalConfirmed: true;
}

export function sanitizeListingPayload(
  draft: Omit<
    Listing,
    'status' | 'rejectionReason' | 'reportsCount' | 'createdAt' | 'moderatedAt'
  >,
  authenticatedUid: string
): SanitizedListingCore {
  const safeDistrict: DistrictId = ALLOWED_DISTRICTS.has(draft.district)
    ? draft.district
    : 'centre_ville';
  const safeType: PropertyType = ALLOWED_PROPERTY_TYPES.has(draft.propertyType)
    ? draft.propertyType
    : 'studio';

  const safeTitleAr = clampString(draft.titleAr, BLUEPRINT_LIMITS.TITLE_MAX, 'سكن للكراء بالرشيدية');
  const safeTitleFr = clampString(draft.titleFr, BLUEPRINT_LIMITS.TITLE_MAX, safeTitleAr);
  const safeDescAr = clampString(
    draft.descriptionAr,
    BLUEPRINT_LIMITS.DESC_MAX,
    'سكن متاح للكراء في مدينة الرشيدية.'
  );
  const safeDescFr = clampString(draft.descriptionFr, BLUEPRINT_LIMITS.DESC_MAX, safeDescAr);
  const safeAddrAr = clampString(draft.addressAr, BLUEPRINT_LIMITS.ADDRESS_MAX, 'الرشيدية');
  const safeAddrFr = clampString(draft.addressFr, BLUEPRINT_LIMITS.ADDRESS_MAX, safeAddrAr);

  const safePrice = Math.min(100000, Math.max(50, Math.round(Number(draft.priceMAD) || 50)));
  const safeRooms = Math.min(20, Math.max(1, Math.round(Number(draft.rooms) || 1)));

  const safeAmenities = Array.from(
    new Set(
      (Array.isArray(draft.amenities) ? draft.amenities : []).filter((a) =>
        ALLOWED_AMENITIES.has(a)
      )
    )
  ).slice(0, BLUEPRINT_LIMITS.MAX_AMENITIES);

  const safePhotos = (Array.isArray(draft.photos) ? draft.photos : [])
    .filter((p): p is string => typeof p === 'string' && p.trim().length > 0)
    .map((p) => p.trim().slice(0, BLUEPRINT_LIMITS.URL_MAX))
    .slice(0, BLUEPRINT_LIMITS.MAX_PHOTOS);

  const safeVideos: MediaItem[] = (Array.isArray(draft.videos) ? draft.videos : [])
    .filter((v) => v && typeof v.url === 'string' && v.url.trim().length > 0)
    .slice(0, BLUEPRINT_LIMITS.MAX_VIDEOS)
    .map((v, idx) => ({
      id: sanitizeFirestoreId(v.id || `vid_${idx}`, 'vid'),
      type: 'video',
      url: v.url.trim().slice(0, BLUEPRINT_LIMITS.URL_MAX),
      ...(v.captionAr ? { captionAr: clampString(v.captionAr, 160) } : {}),
      ...(v.captionFr ? { captionFr: clampString(v.captionFr, 160) } : {}),
      ...(typeof v.sizeBytes === 'number' ? { sizeBytes: Math.max(0, Math.round(v.sizeBytes)) } : {}),
      ...(v.mimeType ? { mimeType: clampString(v.mimeType, 64) } : {}),
    }));

  return {
    id: sanitizeFirestoreId(draft.id, 'ifri'),
    ownerId: sanitizeFirestoreId(authenticatedUid, 'usr'),
    ownerName: clampString(draft.ownerName || draft.contact?.contactName, BLUEPRINT_LIMITS.NAME_MAX, 'IFRI Owner'),
    city: 'Errachidia',
    district: safeDistrict,
    addressAr: safeAddrAr.length >= 1 ? safeAddrAr : 'الرشيدية',
    addressFr: safeAddrFr.length >= 1 ? safeAddrFr : 'Errachidia',
    titleAr: safeTitleAr.length >= 4 ? safeTitleAr : 'سكن بالرشيدية',
    titleFr: safeTitleFr.length >= 4 ? safeTitleFr : 'Logement Errachidia',
    descriptionAr: safeDescAr.length >= 10 ? safeDescAr : 'سكن متاح للكراء في مدينة الرشيدية.',
    descriptionFr: safeDescFr.length >= 10 ? safeDescFr : 'Logement disponible à la location à Errachidia.',
    priceMAD: safePrice,
    rooms: safeRooms,
    propertyType: safeType,
    amenities: safeAmenities,
    photos: safePhotos,
    videos: safeVideos,
    coordinates: clampErrachidiaCoordinates(draft.coordinates),
    contact: {
      contactName: clampString(draft.contact?.contactName, BLUEPRINT_LIMITS.NAME_MAX, 'مالك السكن'),
      phone: clampString(draft.contact?.phone, BLUEPRINT_LIMITS.PHONE_MAX),
      whatsapp: clampString(draft.contact?.whatsapp, BLUEPRINT_LIMITS.PHONE_MAX),
      email: clampString(draft.contact?.email, BLUEPRINT_LIMITS.EMAIL_MAX),
      sharePhone: Boolean(draft.contact?.sharePhone),
      shareWhatsapp: Boolean(draft.contact?.shareWhatsapp),
      shareEmail: Boolean(draft.contact?.shareEmail),
      preferredHoursAr: clampString(draft.contact?.preferredHoursAr, BLUEPRINT_LIMITS.HOURS_MAX),
      preferredHoursFr: clampString(draft.contact?.preferredHoursFr, BLUEPRINT_LIMITS.HOURS_MAX),
    },
    available: Boolean(draft.available),
    status: 'pending',
    reportsCount: 0,
    legalConfirmed: true,
  };
}

export function sanitizeInquiryPayload(input: {
  id: string;
  listingId: string;
  landlordId: string;
  studentId: string;
  studentName: string;
  studentPhone: string;
  studentEmail: string;
  moveInDate: string;
  message: string;
}) {
  return {
    id: sanitizeFirestoreId(input.id, 'inq'),
    listingId: sanitizeFirestoreId(input.listingId, 'ifri'),
    landlordId: sanitizeFirestoreId(input.landlordId, 'usr'),
    studentId: sanitizeFirestoreId(input.studentId, 'usr'),
    studentName: clampString(input.studentName, BLUEPRINT_LIMITS.NAME_MAX, 'Student'),
    studentPhone: clampString(input.studentPhone, BLUEPRINT_LIMITS.PHONE_MAX, '0600000000'),
    studentEmail: clampString(input.studentEmail, BLUEPRINT_LIMITS.EMAIL_MAX, 'student@ifri.ma'),
    moveInDate: clampString(input.moveInDate, BLUEPRINT_LIMITS.MOVE_IN_MAX, '2026-12-01'),
    message: clampString(input.message, BLUEPRINT_LIMITS.INQUIRY_MESSAGE_MAX, 'Interested'),
    status: 'pending' as const,
  };
}
