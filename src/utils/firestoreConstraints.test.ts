import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BLUEPRINT_LIMITS,
  clampErrachidiaCoordinates,
  sanitizeFirestoreId,
  sanitizeInquiryPayload,
  sanitizeListingPayload,
} from './firestoreConstraints';

test('sanitizeListingPayload enforces Errachidia bounds, pending status, and omits ownerEmail PII', () => {
  const longText = 'أ'.repeat(3000);
  const sanitized = sanitizeListingPayload(
    {
      id: 'bad/id with spaces!',
      ownerId: 'spoofed-id',
      ownerName: 'A'.repeat(200),
      ownerEmail: 'secret@gmail.com',
      city: 'Errachidia',
      district: 'pres_fste',
      addressAr: longText,
      addressFr: longText,
      titleAr: longText,
      titleFr: longText,
      descriptionAr: longText,
      descriptionFr: longText,
      priceMAD: 999999,
      rooms: 50,
      propertyType: 'studio',
      amenities: ['wifi', 'wifi', 'ac', 'kitchen', 'balcony', 'parking', 'furnished', 'water_heater', 'washing_machine', 'near_university'],
      photos: Array.from({ length: 12 }, (_, i) => `/uploads/img_${i}.jpg`),
      videos: Array.from({ length: 5 }, (_, i) => ({
        id: `vid_${i}`,
        type: 'video' as const,
        url: `/uploads/vid_${i}.mp4`,
      })),
      coordinates: { lat: 45, lng: 10 },
      contact: {
        contactName: 'Owner',
        phone: '0661000000',
        whatsapp: '0661000000',
        email: 'owner@gmail.com',
        sharePhone: true,
        shareWhatsapp: true,
        shareEmail: false,
        preferredHoursAr: '09-18',
        preferredHoursFr: '09-18',
      },
      available: true,
      legalConfirmed: true,
    },
    'real-auth-uid-123'
  );

  assert.equal(sanitized.ownerId, 'real-auth-uid-123');
  assert.equal(sanitized.status, 'pending');
  assert.equal(sanitized.reportsCount, 0);
  assert.equal(sanitized.city, 'Errachidia');
  assert.equal('ownerEmail' in sanitized, false);
  assert.ok(sanitized.titleAr.length <= BLUEPRINT_LIMITS.TITLE_MAX);
  assert.ok(sanitized.descriptionAr.length <= BLUEPRINT_LIMITS.DESC_MAX);
  assert.ok(sanitized.addressAr.length <= BLUEPRINT_LIMITS.ADDRESS_MAX);
  assert.equal(sanitized.photos.length, BLUEPRINT_LIMITS.MAX_PHOTOS);
  assert.equal(sanitized.videos.length, BLUEPRINT_LIMITS.MAX_VIDEOS);
  assert.equal(sanitized.amenities.length, BLUEPRINT_LIMITS.MAX_AMENITIES);
  assert.equal(sanitized.priceMAD, 100000);
  assert.equal(sanitized.rooms, 20);
  assert.match(sanitized.id, /^[a-zA-Z0-9_-]+$/);
  assert.ok(
    sanitized.coordinates.lat <= BLUEPRINT_LIMITS.MAX_LAT &&
      sanitized.coordinates.lat >= BLUEPRINT_LIMITS.MIN_LAT
  );
});

test('clampErrachidiaCoordinates clamps out-of-bounds points inside Errachidia', () => {
  const clamped = clampErrachidiaCoordinates({ lat: 20, lng: -20 });
  assert.equal(clamped.lat, BLUEPRINT_LIMITS.MIN_LAT);
  assert.equal(clamped.lng, BLUEPRINT_LIMITS.MIN_LNG);
});

test('sanitizeFirestoreId strips unsafe path characters', () => {
  const id = sanitizeFirestoreId('../../etc/passwd');
  assert.match(id, /^[a-zA-Z0-9_-]+$/);
});

test('sanitizeInquiryPayload bounds strings and enforces pending status', () => {
  const inq = sanitizeInquiryPayload({
    id: 'inq-1',
    listingId: 'ifri-1',
    landlordId: 'owner-1',
    studentId: 'stu-1',
    studentName: 'S'.repeat(300),
    studentPhone: '0661000000',
    studentEmail: 'stu@gmail.com',
    moveInDate: '2026-12-01',
    message: 'M'.repeat(2000),
  });
  assert.equal(inq.status, 'pending');
  assert.ok(inq.studentName.length <= BLUEPRINT_LIMITS.NAME_MAX);
  assert.ok(inq.message.length <= BLUEPRINT_LIMITS.INQUIRY_MESSAGE_MAX);
});
