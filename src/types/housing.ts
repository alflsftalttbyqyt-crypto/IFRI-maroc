export type Language = 'ar' | 'fr';

export type UserRole = 'student' | 'landlord';

export type PropertyType =
  | 'studio'
  | 'room'
  | 'apartment'
  | 'house'
  | 'shared';

export type AmenityId =
  | 'wifi'
  | 'ac'
  | 'water_heater'
  | 'furnished'
  | 'kitchen'
  | 'washing_machine'
  | 'balcony'
  | 'parking'
  | 'near_university';

export type DistrictId =
  | 'hay_mohammadi'
  | 'targa_jedida'
  | 'boutalamine'
  | 'ain_el_ati'
  | 'hay_massira'
  | 'centre_ville'
  | 'hay_lhabitat'
  | 'oulad_el_haj'
  | 'route_meknes'
  | 'pres_fste';

export type ModerationStatus = 'pending' | 'approved' | 'rejected';

export type PageView =
  | 'home'
  | 'search'
  | 'detail'
  | 'login'
  | 'register'
  | 'forgot-password'
  | 'student-dashboard'
  | 'landlord-dashboard'
  | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  phone: string;
  role: UserRole;
  passwordHash?: string;
  authProvider?: 'google' | 'email';
}

export interface MediaItem {
  id: string;
  type: 'image' | 'video';
  url: string;
  captionAr?: string;
  captionFr?: string;
  sizeBytes?: number;
  mimeType?: string;
}

export interface ContactPreferences {
  contactName: string;
  phone: string;
  whatsapp: string;
  email: string;
  sharePhone: boolean;
  shareWhatsapp: boolean;
  shareEmail: boolean;
  preferredHoursAr: string;
  preferredHoursFr: string;
}

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface Listing {
  id: string;
  ownerId: string;
  ownerName?: string;
  ownerEmail?: string;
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
  contact: ContactPreferences;
  available: boolean;
  status: ModerationStatus;
  rejectionReason?: string;
  reportsCount?: number;
  legalConfirmed?: boolean;
  moderatedAt?: string;
  lastReportedAt?: string;
  createdAt: string;
}

export interface ListingReport {
  id: string;
  listingId: string;
  reason: string;
  reporterEmail?: string;
  createdAt: string;
}

export interface BlockedUserRecord {
  email: string;
  userId?: string;
  reason?: string;
  blockedAt: string;
}

export interface Inquiry {
  id: string;
  listingId: string;
  landlordId?: string;
  studentId: string;
  studentName: string;
  studentPhone: string;
  studentEmail: string;
  message: string;
  moveInDate: string;
  status: 'pending' | 'replied';
  createdAt: string;
}

export interface SearchFilters {
  query: string;
  district: DistrictId | 'all';
  propertyType: PropertyType | 'all';
  minPrice: string;
  maxPrice: string;
  minRooms: string;
  amenities: AmenityId[];
  sortBy: 'newest' | 'price_asc' | 'price_desc';
}
