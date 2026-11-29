import test from 'node:test';
import assert from 'node:assert/strict';
import { Listing } from '../types/housing';
import {
  coordsToMapPoint,
  DEFAULT_FILTERS,
  filterAndSortListings,
  filterPublicApprovedListings,
  getVisibleSpaces,
  hashUserPassword,
  isErrachidiaListing,
  isValidEmail,
  isValidErrachidiaCoordinates,
  mapPointToCoords,
  MAX_IMAGE_SIZE_BYTES,
  MAX_VIDEO_SIZE_BYTES,
  validateListingDraft,
  validateMediaFileMeta,
  validateRegistrationInput,
} from './listings';

const TEST_LISTINGS: Listing[] = [
  {
    id: 'test-101',
    ownerId: 'user-landlord-1',
    city: 'Errachidia',
    district: 'pres_fste',
    addressAr: 'تجزئة النخيل قرب كلية العلوم والتقنيات',
    addressFr: 'Lotissement Ennakhil près FSTE',
    titleAr: 'ستوديو هادئ قرب الكلية',
    titleFr: 'Studio calme proche FSTE',
    descriptionAr: 'ستوديو مجهز لطلبة الرشيدية.',
    descriptionFr: 'Studio équipé pour étudiants à Errachidia.',
    priceMAD: 1350,
    rooms: 1,
    propertyType: 'studio',
    amenities: ['wifi', 'furnished', 'near_university'],
    photos: [],
    videos: [],
    coordinates: { lat: 31.9388, lng: -4.4552 },
    contact: {
      contactName: 'مالك تجريبي',
      phone: '0662-000-001',
      whatsapp: '0662-000-001',
      email: 'owner1@example.com',
      sharePhone: true,
      shareWhatsapp: true,
      shareEmail: false,
      preferredHoursAr: '09:00 - 20:00',
      preferredHoursFr: '09h00 - 20h00',
    },
    available: true,
    status: 'approved',
    createdAt: '2026-11-24T10:00:00Z',
  },
  {
    id: 'test-102',
    ownerId: 'user-landlord-2',
    city: 'Errachidia',
    district: 'boutalamine',
    addressAr: 'درب الواحة، بوتلامين',
    addressFr: 'Derb Al Waha, Boutalamine',
    titleAr: 'منزل بإطلالة على الواحة في بوتلامين',
    titleFr: 'Maison vue palmeraie à Boutalamine',
    descriptionAr: 'منزل هادئ من 4 غرف.',
    descriptionFr: 'Maison calme 4 chambres vue palmeraie.',
    priceMAD: 3200,
    rooms: 4,
    propertyType: 'house',
    amenities: ['ac', 'kitchen', 'parking'],
    photos: [],
    videos: [],
    coordinates: { lat: 31.9412, lng: -4.412 },
    contact: {
      contactName: 'مالك تجريبي 2',
      phone: '0662-000-002',
      whatsapp: '0662-000-002',
      email: 'owner2@example.com',
      sharePhone: true,
      shareWhatsapp: false,
      shareEmail: true,
      preferredHoursAr: '10:00 - 18:00',
      preferredHoursFr: '10h00 - 18h00',
    },
    available: true,
    status: 'approved',
    createdAt: '2026-11-20T18:00:00Z',
  },
];

test('filterAndSortListings strictly excludes non-Errachidia properties and non-approved listings', () => {
  const mixed: Listing[] = [
    ...TEST_LISTINGS,
    {
      ...TEST_LISTINGS[0],
      id: 'outside-city',
      city: 'Meknes' as unknown as 'Errachidia',
      titleAr: 'شقة في مكناس',
    },
    {
      ...TEST_LISTINGS[0],
      id: 'pending-listing',
      status: 'pending',
    },
    {
      ...TEST_LISTINGS[0],
      id: 'rejected-listing',
      status: 'rejected',
      rejectionReason: 'Invalid photos',
    },
  ];

  const results = filterAndSortListings(mixed, DEFAULT_FILTERS);
  assert.equal(results.every((item) => isErrachidiaListing(item) && item.status === 'approved'), true);
  assert.equal(results.some((item) => item.id === 'outside-city'), false);
  assert.equal(results.some((item) => item.id === 'pending-listing'), false);
  assert.equal(results.some((item) => item.id === 'rejected-listing'), false);
  assert.equal(filterPublicApprovedListings(mixed).length, 2);
});

test('filterAndSortListings filters by district, maxPrice, rooms, and amenities', () => {
  const results = filterAndSortListings(TEST_LISTINGS, {
    ...DEFAULT_FILTERS,
    district: 'pres_fste',
    maxPrice: '1500',
    amenities: ['wifi', 'near_university'],
  });
  assert.equal(results.length, 1);
  assert.equal(results[0].id, 'test-101');
});

test('filterAndSortListings sorts by price ascending and descending', () => {
  const asc = filterAndSortListings(TEST_LISTINGS, {
    ...DEFAULT_FILTERS,
    sortBy: 'price_asc',
  });
  assert.ok(asc[0].priceMAD <= asc[1].priceMAD);

  const desc = filterAndSortListings(TEST_LISTINGS, {
    ...DEFAULT_FILTERS,
    sortBy: 'price_desc',
  });
  assert.ok(desc[0].priceMAD >= desc[1].priceMAD);
});

test('filterAndSortListings supports Arabic and French keyword queries', () => {
  const arMatch = filterAndSortListings(TEST_LISTINGS, {
    ...DEFAULT_FILTERS,
    query: 'بوتلامين',
  });
  assert.equal(arMatch.length, 1);
  assert.equal(arMatch[0].district, 'boutalamine');

  const frMatch = filterAndSortListings(TEST_LISTINGS, {
    ...DEFAULT_FILTERS,
    query: 'palmeraie',
  });
  assert.ok(frMatch.length >= 1);
});

test('validateListingDraft requires legal confirmation and required fields in Arabic and French', () => {
  const emptyErrorsAr = validateListingDraft(
    {
      titleAr: '',
      titleFr: '',
      descriptionAr: '',
      descriptionFr: '',
      priceMAD: '',
      rooms: '',
      propertyType: '',
      district: '',
      addressAr: '',
      addressFr: '',
      amenities: [],
      contactName: '',
      phone: '',
      whatsapp: '',
      email: '',
      sharePhone: false,
      shareWhatsapp: false,
      shareEmail: false,
      coordinates: null,
      legalConfirmed: false,
    },
    'ar'
  );
  assert.ok(emptyErrorsAr.length >= 7);

  const missingLegalErrors = validateListingDraft(
    {
      titleAr: 'ستوديو مريح قرب الكلية',
      titleFr: '',
      descriptionAr: 'ستوديو مجهز بالكامل وقريب من جميع المرافق الأساسية.',
      descriptionFr: '',
      priceMAD: '1400',
      rooms: '1',
      propertyType: 'studio',
      district: 'pres_fste',
      addressAr: 'تجزئة النخيل قرب الكلية',
      addressFr: '',
      amenities: ['wifi'],
      contactName: 'أحمد',
      phone: '0661223344',
      whatsapp: '',
      email: '',
      sharePhone: true,
      shareWhatsapp: false,
      shareEmail: false,
      coordinates: { lat: 31.9388, lng: -4.4552 },
      legalConfirmed: false,
    },
    'fr'
  );
  assert.equal(missingLegalErrors.length, 1);

  const validErrors = validateListingDraft(
    {
      titleAr: 'ستوديو مريح قرب الكلية',
      titleFr: '',
      descriptionAr: 'ستوديو مجهز بالكامل وقريب من جميع المرافق الأساسية.',
      descriptionFr: '',
      priceMAD: '1400',
      rooms: '1',
      propertyType: 'studio',
      district: 'pres_fste',
      addressAr: 'تجزئة النخيل قرب الكلية',
      addressFr: '',
      amenities: ['wifi'],
      contactName: 'أحمد',
      phone: '0661223344',
      whatsapp: '',
      email: '',
      sharePhone: true,
      shareWhatsapp: false,
      shareEmail: false,
      coordinates: { lat: 31.9388, lng: -4.4552 },
      legalConfirmed: true,
    },
    'fr'
  );
  assert.equal(validErrors.length, 0);
});

test('validateMediaFileMeta accepts JPG/PNG/WEBP images and MP4 videos within size limits and rejects unsafe types', () => {
  assert.equal(
    validateMediaFileMeta({ name: 'room.jpg', type: 'image/jpeg', size: 1024 }, 'image', 'ar'),
    null
  );
  assert.equal(
    validateMediaFileMeta({ name: 'room.png', type: 'image/png', size: 2048 }, 'image', 'fr'),
    null
  );
  assert.equal(
    validateMediaFileMeta({ name: 'room.webp', type: 'image/webp', size: 2048 }, 'image', 'fr'),
    null
  );
  assert.equal(
    validateMediaFileMeta({ name: 'tour.mp4', type: 'video/mp4', size: 1024 * 1024 }, 'video', 'ar'),
    null
  );

  // Reject SVG, GIF, oversized images, and MOV videos
  assert.ok(
    validateMediaFileMeta({ name: 'vector.svg', type: 'image/svg+xml', size: 512 }, 'image', 'fr')
  );
  assert.ok(
    validateMediaFileMeta(
      { name: 'huge.jpg', type: 'image/jpeg', size: MAX_IMAGE_SIZE_BYTES + 1 },
      'image',
      'ar'
    )
  );
  assert.ok(
    validateMediaFileMeta({ name: 'clip.mov', type: 'video/quicktime', size: 5000 }, 'video', 'fr')
  );
  assert.ok(
    validateMediaFileMeta(
      { name: 'huge.mp4', type: 'video/mp4', size: MAX_VIDEO_SIZE_BYTES + 1 },
      'video',
      'ar'
    )
  );
});

test('Errachidia coordinate projection round-trips within city bounds', () => {
  const point = coordsToMapPoint(31.9314, -4.4266);
  const back = mapPointToCoords(point.x, point.y);
  assert.equal(isValidErrachidiaCoordinates(back.lat, back.lng), true);
  assert.ok(Math.abs(back.lat - 31.9314) < 0.002);
  assert.ok(Math.abs(back.lng - -4.4266) < 0.002);
});

test('isValidEmail and validateRegistrationInput enforce valid unique email', () => {
  assert.equal(isValidEmail('student@ifri.ma'), true);
  assert.equal(isValidEmail('not-an-email'), false);

  const dupErr = validateRegistrationInput(
    {
      name: 'Youssef',
      email: 'Salma.Etudiante@ifri.ma',
      phone: '0661000000',
      password: 'password123',
      existingEmails: ['salma.etudiante@ifri.ma'],
    },
    'ar'
  );
  assert.ok(dupErr && dupErr.length > 0);

  const ok = validateRegistrationInput(
    {
      name: 'Youssef',
      email: 'youssef@umi.ac.ma',
      phone: '0661000000',
      password: 'password123',
      existingEmails: ['salma.etudiante@ifri.ma'],
    },
    'fr'
  );
  assert.equal(ok, null);
});

test('getVisibleSpaces hides the opposite space based on entered space or user role', () => {
  assert.deepEqual(getVisibleSpaces(null, 'home'), {
    showStudentSpace: true,
    showLandlordSpace: true,
  });
  assert.deepEqual(getVisibleSpaces(null, 'student-dashboard'), {
    showStudentSpace: true,
    showLandlordSpace: false,
  });
  assert.deepEqual(getVisibleSpaces(null, 'landlord-dashboard'), {
    showStudentSpace: false,
    showLandlordSpace: true,
  });
  assert.deepEqual(getVisibleSpaces({ role: 'student' }, 'home'), {
    showStudentSpace: true,
    showLandlordSpace: false,
  });
  assert.deepEqual(getVisibleSpaces({ role: 'landlord' }, 'search'), {
    showStudentSpace: false,
    showLandlordSpace: true,
  });
  assert.deepEqual(getVisibleSpaces(null, 'register', 'landlord'), {
    showStudentSpace: false,
    showLandlordSpace: true,
  });
  assert.deepEqual(getVisibleSpaces(null, 'forgot-password', 'student'), {
    showStudentSpace: true,
    showLandlordSpace: false,
  });
});

test('hashUserPassword produces deterministic SHA-256 digest normalized by email', async () => {
  const h1 = await hashUserPassword('Student@IFRI.ma', 'secret123');
  const h2 = await hashUserPassword(' student@ifri.ma ', 'secret123');
  const h3 = await hashUserPassword('student@ifri.ma', 'different');
  assert.equal(h1, h2);
  assert.notEqual(h1, h3);
  assert.equal(h1.length, 64);
});
