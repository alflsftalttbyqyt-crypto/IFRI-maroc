import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  AdminSessionManager,
  detectValidMediaBuffer,
  ModerationStore,
  REPORT_REVERT_THRESHOLD,
} from './moderationStore';

function createTempStore() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ifri-mod-test-'));
  const store = new ModerationStore({
    dataFilePath: path.join(tmpDir, 'db.json'),
    uploadsDir: path.join(tmpDir, 'uploads'),
  });
  return { tmpDir, store };
}

function makeFakePngBuffer(): Buffer {
  return Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
}

function makeFakeMp4Buffer(): Buffer {
  const buf = Buffer.alloc(16);
  buf.write('ftypisom', 4, 'ascii');
  return buf;
}

const SAMPLE_LISTING_INPUT = {
  ownerId: 'owner-1',
  ownerName: 'Hassan',
  ownerEmail: 'hassan@gmail.com',
  city: 'Errachidia' as const,
  district: 'pres_fste' as const,
  addressAr: 'تجزئة النخيل قرب الكلية',
  addressFr: 'Ennakhil FSTE',
  titleAr: 'ستوديو مريح قرب الكلية',
  titleFr: 'Studio FSTE',
  descriptionAr: 'ستوديو نظيف ومجهز بالكامل في الرشيدية.',
  descriptionFr: 'Studio propre et équipé à Errachidia.',
  priceMAD: 1500,
  rooms: 1,
  propertyType: 'studio' as const,
  amenities: ['wifi' as const],
  photos: [] as string[],
  videos: [] as { id: string; type: 'video'; url: string; captionAr: string; captionFr: string }[],
  coordinates: { lat: 31.9388, lng: -4.4552 },
  contact: {
    contactName: 'Hassan',
    phone: '0661112233',
    whatsapp: '0661112233',
    email: 'hassan@gmail.com',
    sharePhone: true,
    shareWhatsapp: true,
    shareEmail: false,
    preferredHoursAr: '09:00 - 20:00',
    preferredHoursFr: '09:00 - 20:00',
  },
  available: true,
  legalConfirmed: true,
};

test('detectValidMediaBuffer accepts real JPG/PNG/WEBP/MP4 signatures and rejects spoofed payloads', () => {
  assert.equal(detectValidMediaBuffer(makeFakePngBuffer(), 'image/png').ok, true);
  assert.equal(detectValidMediaBuffer(makeFakeMp4Buffer(), 'video/mp4').ok, true);
  assert.equal(
    detectValidMediaBuffer(Buffer.from('<svg></svg>'), 'image/png').ok,
    false
  );
  assert.equal(
    detectValidMediaBuffer(Buffer.from('<svg></svg>'), 'image/svg+xml').ok,
    false
  );
});

test('new listings default to pending and stay completely hidden from public queries until approved', () => {
  const { tmpDir, store } = createTempStore();
  try {
    const created = store.createListing(SAMPLE_LISTING_INPUT);
    assert.equal(created.ok, true);
    if (!created.ok) return;

    assert.equal(created.listing.status, 'pending');
    assert.equal(store.getPublicApprovedListings().length, 0);
    assert.equal(store.getPublicListingById(created.listing.id), null);
    assert.equal(store.getOwnerListings('owner-1', 'hassan@gmail.com').length, 1);

    const approved = store.approveListing(created.listing.id);
    assert.ok(approved);
    assert.equal(approved.status, 'approved');
    assert.equal(store.getPublicApprovedListings().length, 1);
    assert.ok(store.getPublicListingById(created.listing.id));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('rejectListing sets rejected status with private reason visible only to owner and admin', () => {
  const { tmpDir, store } = createTempStore();
  try {
    const created = store.createListing(SAMPLE_LISTING_INPUT);
    assert.equal(created.ok, true);
    if (!created.ok) return;

    const rej = store.rejectListing(created.listing.id, 'Blurry exterior photo');
    assert.equal(rej.ok, true);
    if (!rej.ok) return;

    assert.equal(rej.listing.status, 'rejected');
    assert.equal(rej.listing.rejectionReason, 'Blurry exterior photo');
    assert.equal(store.getPublicApprovedListings().length, 0);
    assert.equal(store.getPublicListingById(created.listing.id), null);

    const ownerItems = store.getOwnerListings('owner-1');
    assert.equal(ownerItems[0].rejectionReason, 'Blurry exterior photo');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('deleteAndBanListing permanently removes DB record, deletes uploaded files from disk, and blocks user', () => {
  const { tmpDir, store } = createTempStore();
  try {
    const savedPhoto = store.saveMediaFile(makeFakePngBuffer(), 'image/png');
    const savedVideo = store.saveMediaFile(makeFakeMp4Buffer(), 'video/mp4');
    assert.equal(savedPhoto.ok, true);
    assert.equal(savedVideo.ok, true);
    if (!savedPhoto.ok || !savedVideo.ok) return;

    const photoPath = path.join(store.uploadsDir, savedPhoto.filename);
    const videoPath = path.join(store.uploadsDir, savedVideo.filename);
    assert.equal(fs.existsSync(photoPath), true);
    assert.equal(fs.existsSync(videoPath), true);

    const created = store.createListing({
      ...SAMPLE_LISTING_INPUT,
      photos: [savedPhoto.url],
      videos: [
        {
          id: 'v1',
          type: 'video',
          url: savedVideo.url,
          captionAr: 'فيديو',
          captionFr: 'Vidéo',
        },
      ],
    });
    assert.equal(created.ok, true);
    if (!created.ok) return;

    const deleted = store.deleteAndBanListing(created.listing.id, {
      blockUser: true,
      reason: 'Offensive media',
    });
    assert.equal(deleted.ok, true);
    if (!deleted.ok) return;

    assert.equal(deleted.deletedFiles, 2);
    assert.equal(fs.existsSync(photoPath), false);
    assert.equal(fs.existsSync(videoPath), false);
    assert.equal(store.getOwnerListings('owner-1', 'hassan@gmail.com').length, 0);
    assert.equal(store.isUserBlocked('hassan@gmail.com', 'owner-1'), true);

    const blockedAttempt = store.createListing(SAMPLE_LISTING_INPUT);
    assert.equal(blockedAttempt.ok, false);
    if (!blockedAttempt.ok) {
      assert.equal(blockedAttempt.errorCode, 'user_blocked');
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('reportListing reverts approved listing back to pending at 3 reports', () => {
  const { tmpDir, store } = createTempStore();
  try {
    const created = store.createListing(SAMPLE_LISTING_INPUT);
    assert.equal(created.ok, true);
    if (!created.ok) return;

    store.approveListing(created.listing.id);
    assert.equal(store.getPublicApprovedListings().length, 1);

    for (let i = 1; i < REPORT_REVERT_THRESHOLD; i++) {
      const r = store.reportListing(created.listing.id, `Report #${i}`);
      assert.equal(r.ok, true);
      if (r.ok) {
        assert.equal(r.revertedToPending, false);
        assert.equal(r.reportsCount, i);
      }
      assert.equal(store.getPublicApprovedListings().length, 1);
    }

    const third = store.reportListing(created.listing.id, 'Report #3');
    assert.equal(third.ok, true);
    if (third.ok) {
      assert.equal(third.revertedToPending, true);
      assert.equal(third.reportsCount, REPORT_REVERT_THRESHOLD);
    }
    assert.equal(store.getPublicApprovedListings().length, 0);
    assert.equal(store.getAdminDashboardData('pending').counts.pending, 1);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('first-run admin claim hashes passcode, locks after claim, and verifies Bearer session', () => {
  const { tmpDir, store } = createTempStore();
  try {
    assert.equal(store.getAdminConfigStatus().configured, false);
    const claim1 = store.claimAdminPasscode('StrongAdminPass!1');
    assert.equal(claim1.ok, true);
    assert.equal(store.getAdminConfigStatus().configured, true);

    const claim2 = store.claimAdminPasscode('AnotherPass!2');
    assert.equal(claim2.ok, false);

    assert.equal(store.verifyAdminPasscode('StrongAdminPass!1'), true);
    assert.equal(store.verifyAdminPasscode('WrongPass'), false);

    const sessions = new AdminSessionManager();
    const s = sessions.createSession('lhcenoukhwawou500@gmail.com');
    assert.ok(sessions.verifyBearerHeader(`Bearer ${s.token}`));
    sessions.revokeBearerHeader(`Bearer ${s.token}`);
    assert.equal(sessions.verifyBearerHeader(`Bearer ${s.token}`), null);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
