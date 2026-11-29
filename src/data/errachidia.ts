import { AmenityId, DistrictId, Inquiry, Listing, PropertyType, User } from '../types/housing';

export interface DistrictMeta {
  id: DistrictId;
  nameAr: string;
  nameFr: string;
  lat: number;
  lng: number;
  // Normalized SVG coordinates on the Errachidia cartographic canvas (0..1000 x 0..600)
  mapX: number;
  mapY: number;
  nearbyLandmarkAr: string;
  nearbyLandmarkFr: string;
}

export const ERRACHIDIA_BOUNDS = {
  minLat: 31.895,
  maxLat: 31.965,
  minLng: -4.475,
  maxLng: -4.385,
  centerLat: 31.9314,
  centerLng: -4.4266,
};

export const ERRACHIDIA_DISTRICTS: DistrictMeta[] = [
  {
    id: 'pres_fste',
    nameAr: 'قرب الكلية (FSTE / الكلية متعددة التخصصات)',
    nameFr: 'Près des Facultés (FSTE / Polydisciplinaire)',
    lat: 31.9388,
    lng: -4.4552,
    mapX: 225,
    mapY: 185,
    nearbyLandmarkAr: 'كلية العلوم والتقنيات FSTE',
    nearbyLandmarkFr: 'FSTE & Campus Universitaire',
  },
  {
    id: 'hay_mohammadi',
    nameAr: 'الحي المحمدي',
    nameFr: 'Hay El Mohammadi',
    lat: 31.9345,
    lng: -4.4385,
    mapX: 380,
    mapY: 220,
    nearbyLandmarkAr: 'طريق مكناس ومرافق الطلبة',
    nearbyLandmarkFr: 'Axe Route de Meknès',
  },
  {
    id: 'centre_ville',
    nameAr: 'وسط المدينة (شارع مولاي علي الشريف)',
    nameFr: 'Centre Ville (Av. Moulay Ali Chérif)',
    lat: 31.9314,
    lng: -4.4266,
    mapX: 505,
    mapY: 275,
    nearbyLandmarkAr: 'ساحة الحسن الثاني والمحطة الطرقية',
    nearbyLandmarkFr: 'Place Hassan II & Gare Routière',
  },
  {
    id: 'ain_el_ati',
    nameAr: 'عين العاطي (1 و 2)',
    nameFr: 'Ain El Ati (1 & 2)',
    lat: 31.9225,
    lng: -4.4195,
    mapX: 580,
    mapY: 365,
    nearbyLandmarkAr: 'وادي زيز وقنطرة عين العاطي',
    nearbyLandmarkFr: 'Oued Ziz & Pont Ain El Ati',
  },
  {
    id: 'boutalamine',
    nameAr: 'بوتلامين',
    nameFr: 'Boutalamine',
    lat: 31.9412,
    lng: -4.412,
    mapX: 675,
    mapY: 170,
    nearbyLandmarkAr: 'المستشفى الجهوي مولاي علي الشريف',
    nearbyLandmarkFr: 'Hôpital Régional & Oasis',
  },
  {
    id: 'targa_jedida',
    nameAr: 'تاركة الجديدة',
    nameFr: 'Targa Jedida',
    lat: 31.9265,
    lng: -4.4045,
    mapX: 745,
    mapY: 315,
    nearbyLandmarkAr: 'الواحة الشرقية وطريق أرفود',
    nearbyLandmarkFr: 'Palmeraie Est & Route d’Erfoud',
  },
  {
    id: 'hay_massira',
    nameAr: 'حي المسيرة',
    nameFr: 'Hay Al Massira',
    lat: 31.9195,
    lng: -4.4355,
    mapX: 410,
    mapY: 415,
    nearbyLandmarkAr: 'الثانوية التقنية وحي المسيرة',
    nearbyLandmarkFr: 'Lycée Technique & Secteur Sud',
  },
  {
    id: 'hay_lhabitat',
    nameAr: 'حي لابيطا',
    nameFr: "Hay L'Habitat",
    lat: 31.9362,
    lng: -4.4285,
    mapX: 480,
    mapY: 205,
    nearbyLandmarkAr: 'شارع محمد السادس',
    nearbyLandmarkFr: 'Avenue Mohammed VI',
  },
  {
    id: 'oulad_el_haj',
    nameAr: 'حي أولاد الحاج',
    nameFr: 'Hay Oulad El Haj',
    lat: 31.9165,
    lng: -4.411,
    mapX: 660,
    mapY: 445,
    nearbyLandmarkAr: 'الحي الجامعي الجديد',
    nearbyLandmarkFr: 'Zone Cité Universitaire',
  },
  {
    id: 'route_meknes',
    nameAr: 'طريق مكناس',
    nameFr: 'Route de Meknès',
    lat: 31.9465,
    lng: -4.448,
    mapX: 295,
    mapY: 115,
    nearbyLandmarkAr: 'المدخل الشمالي لمدينة الرشيدية',
    nearbyLandmarkFr: 'Entrée Nord Errachidia',
  },
];

export const ERRACHIDIA_LANDMARKS = [
  { id: 'fste', labelAr: 'كلية العلوم والتقنيات FSTE', labelFr: 'FSTE Errachidia', mapX: 205, mapY: 165 },
  { id: 'fpe', labelAr: 'الكلية متعددة التخصصات', labelFr: 'Faculté Polydisciplinaire', mapX: 265, mapY: 225 },
  { id: 'gare', labelAr: 'المحطة الطرقية', labelFr: 'Gare Routière', mapX: 495, mapY: 300 },
  { id: 'hopital', labelAr: 'المستشفى الجهوي', labelFr: 'Hôpital Moulay Ali Chérif', mapX: 635, mapY: 195 },
];

export const PROPERTY_TYPES: PropertyType[] = ['studio', 'room', 'apartment', 'house', 'shared'];

export const AMENITIES: AmenityId[] = [
  'wifi',
  'ac',
  'water_heater',
  'furnished',
  'kitchen',
  'washing_machine',
  'balcony',
  'parking',
  'near_university',
];

export const DEMO_USERS: User[] = [
  {
    id: 'user-student-1',
    name: 'سلمى بنعلي / Salma Benali',
    email: 'salma.etudiante@ifri.ma',
    emailVerified: true,
    phone: '0661-428-910',
    role: 'student',
  },
  {
    id: 'user-landlord-1',
    name: 'الحسن العلوي / Lahcen Alaoui',
    email: 'lahcen.proprio@ifri.ma',
    emailVerified: true,
    phone: '0662-814-320',
    role: 'landlord',
  },
];

export const SEED_LISTINGS: Listing[] = [];

export const SEED_INQUIRIES: Inquiry[] = [];
