import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { signInWithPopup, signOut, User as FirebaseUser } from 'firebase/auth';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  BlockedUserRecord,
  Inquiry,
  Listing,
  ListingReport,
  ModerationStatus,
  User,
  UserRole,
} from '../types/housing';
import {
  BLUEPRINT_LIMITS,
  clampString,
  sanitizeFirestoreId,
  sanitizeInquiryPayload,
  sanitizeListingPayload,
} from '../utils/firestoreConstraints';

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (value && typeof value === 'object' && 'toDate' in value) {
    const fn = (value as { toDate?: () => Date }).toDate;
    if (typeof fn === 'function') {
      return fn().toISOString();
    }
  }
  if (typeof value === 'string' && value.length > 0) {
    return value;
  }
  return new Date().toISOString();
}

function mapDocToListing(id: string, data: Record<string, unknown>): Listing {
  return {
    id,
    ownerId: String(data.ownerId || ''),
    ownerName: typeof data.ownerName === 'string' ? data.ownerName : undefined,
    city: 'Errachidia',
    district: data.district as Listing['district'],
    addressAr: String(data.addressAr || ''),
    addressFr: String(data.addressFr || ''),
    titleAr: String(data.titleAr || ''),
    titleFr: String(data.titleFr || ''),
    descriptionAr: String(data.descriptionAr || ''),
    descriptionFr: String(data.descriptionFr || ''),
    priceMAD: Number(data.priceMAD || 0),
    rooms: Number(data.rooms || 1),
    propertyType: data.propertyType as Listing['propertyType'],
    amenities: Array.isArray(data.amenities) ? (data.amenities as Listing['amenities']) : [],
    photos: Array.isArray(data.photos) ? (data.photos as string[]) : [],
    videos: Array.isArray(data.videos) ? (data.videos as Listing['videos']) : [],
    coordinates: (data.coordinates as Listing['coordinates']) ?? { lat: 31.9314, lng: -4.4266 },
    contact: data.contact as Listing['contact'],
    available: Boolean(data.available),
    status: (data.status as ModerationStatus) || 'pending',
    ...(typeof data.rejectionReason === 'string' ? { rejectionReason: data.rejectionReason } : {}),
    reportsCount: typeof data.reportsCount === 'number' ? data.reportsCount : 0,
    legalConfirmed: Boolean(data.legalConfirmed),
    ...(data.moderatedAt ? { moderatedAt: timestampToIso(data.moderatedAt) } : {}),
    ...(data.lastReportedAt ? { lastReportedAt: timestampToIso(data.lastReportedAt) } : {}),
    createdAt: timestampToIso(data.createdAt),
  };
}

function mapDocToInquiry(id: string, data: Record<string, unknown>): Inquiry {
  return {
    id,
    listingId: String(data.listingId || ''),
    landlordId: typeof data.landlordId === 'string' ? data.landlordId : undefined,
    studentId: String(data.studentId || ''),
    studentName: String(data.studentName || ''),
    studentPhone: String(data.studentPhone || ''),
    studentEmail: String(data.studentEmail || ''),
    message: String(data.message || ''),
    moveInDate: String(data.moveInDate || ''),
    status: data.status === 'replied' ? 'replied' : 'pending',
    createdAt: timestampToIso(data.createdAt),
  };
}

// ---- Google Auth & User Profile Sync (Split PII Collection) ----

export async function signInWithGoogleRole(
  preferredRole: UserRole
): Promise<
  | { ok: true; user: User; isNewAccount: boolean }
  | { ok: false; blocked?: boolean; error: string }
> {
  try {
    const credential = await signInWithPopup(auth, googleProvider);
    const fbUser = credential.user;
    return await syncFirebaseUserProfile(fbUser, preferredRole);
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Google sign-in failed.';
    return { ok: false, error: msg };
  }
}

export async function syncFirebaseUserProfile(
  fbUser: FirebaseUser,
  preferredRole?: UserRole
): Promise<
  | { ok: true; user: User; isNewAccount: boolean }
  | { ok: false; blocked?: boolean; error: string }
> {
  const uid = sanitizeFirestoreId(fbUser.uid, 'usr');

  try {
    const blockSnap = await getDoc(doc(db, 'blockedUsers', uid));
    if (blockSnap.exists()) {
      await signOut(auth).catch(() => {});
      return { ok: false, blocked: true, error: 'Account blocked by administrator.' };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `blockedUsers/${uid}`);
  }

  let isNewAccount = false;
  let resolvedRole: UserRole = preferredRole || 'student';
  let resolvedName = clampString(
    fbUser.displayName || fbUser.email?.split('@')[0],
    BLUEPRINT_LIMITS.NAME_MAX,
    'IFRI User'
  );
  let resolvedPhone = '';

  try {
    const publicRef = doc(db, 'users', uid);
    const publicSnap = await getDoc(publicRef);

    if (!publicSnap.exists()) {
      isNewAccount = true;
      await setDoc(publicRef, {
        id: uid,
        name: resolvedName,
        role: resolvedRole,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existingData = publicSnap.data();
      if (existingData.role === 'student' || existingData.role === 'landlord') {
        resolvedRole = preferredRole || existingData.role;
      }
      if (typeof existingData.name === 'string' && existingData.name.trim()) {
        resolvedName = clampString(existingData.name, BLUEPRINT_LIMITS.NAME_MAX);
      }
      if (preferredRole && preferredRole !== existingData.role) {
        await updateDoc(publicRef, {
          name: resolvedName,
          role: resolvedRole,
          updatedAt: serverTimestamp(),
        });
      }
    }

    const privateRef = doc(db, 'users', uid, 'private', 'info');
    const privateSnap = await getDoc(privateRef);
    if (privateSnap.exists()) {
      const privData = privateSnap.data();
      if (typeof privData.phone === 'string') {
        resolvedPhone = clampString(privData.phone, BLUEPRINT_LIMITS.PHONE_MAX);
      }
    }

    await setDoc(privateRef, {
      userId: uid,
      email: clampString(fbUser.email, BLUEPRINT_LIMITS.EMAIL_MAX, `${uid}@users.ifri.ma`),
      phone: resolvedPhone,
      emailVerified: Boolean(fbUser.emailVerified),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }

  return {
    ok: true,
    isNewAccount,
    user: {
      id: uid,
      name: resolvedName,
      email: fbUser.email || '',
      emailVerified: Boolean(fbUser.emailVerified),
      phone: resolvedPhone,
      role: resolvedRole,
      authProvider: 'google',
    },
  };
}

export async function signOutFirebaseUser(): Promise<void> {
  await signOut(auth).catch(() => {});
}

// ---- Real-time Subscriptions (Only attached when auth is ready & signed in) ----

export function subscribePublicApprovedListingsFirestore(
  onData: (listings: Listing[]) => void
): () => void {
  const path = 'listings';
  const q = query(collection(db, path), where('status', '==', 'approved'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => mapDocToListing(d.id, d.data() as Record<string, unknown>))
        .filter((l) => l.city === 'Errachidia' && l.status === 'approved')
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeOwnerListingsFirestore(
  ownerUid: string,
  onData: (listings: Listing[]) => void
): () => void {
  const path = 'listings';
  const q = query(collection(db, path), where('ownerId', '==', ownerUid));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => mapDocToListing(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeUserFavoritesFirestore(
  uid: string,
  onData: (listingIds: string[]) => void
): () => void {
  const path = `users/${uid}/favorites`;
  return onSnapshot(
    collection(db, 'users', uid, 'favorites'),
    (snapshot) => {
      onData(snapshot.docs.map((d) => d.id));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function toggleFavoriteFirestore(
  uid: string,
  listingId: string,
  shouldSave: boolean
): Promise<void> {
  const safeUid = sanitizeFirestoreId(uid, 'usr');
  const safeListingId = sanitizeFirestoreId(listingId, 'ifri');
  const path = `users/${safeUid}/favorites/${safeListingId}`;
  try {
    if (shouldSave) {
      await setDoc(doc(db, 'users', safeUid, 'favorites', safeListingId), {
        userId: safeUid,
        listingId: safeListingId,
        createdAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(doc(db, 'users', safeUid, 'favorites', safeListingId));
    }
  } catch (error) {
    handleFirestoreError(error, shouldSave ? OperationType.CREATE : OperationType.DELETE, path);
  }
}

// ---- Listings CRUD (Strict Pre-Moderation) ----

export async function createListingFirestore(
  draft: Omit<
    Listing,
    'status' | 'rejectionReason' | 'reportsCount' | 'createdAt' | 'moderatedAt'
  >,
  ownerUid: string
): Promise<Listing> {
  const sanitized = sanitizeListingPayload(draft, ownerUid);
  const path = `listings/${sanitized.id}`;
  try {
    await setDoc(doc(db, 'listings', sanitized.id), {
      ...sanitized,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
  return {
    ...sanitized,
    createdAt: new Date().toISOString(),
  };
}

export async function updateListingFirestore(
  id: string,
  ownerUid: string,
  patch: Partial<Listing>
): Promise<void> {
  const safeId = sanitizeFirestoreId(id, 'ifri');
  const path = `listings/${safeId}`;
  const definedKeys = Object.keys(patch).filter(
    (k) => patch[k as keyof Listing] !== undefined
  );
  const isAvailabilityOnly =
    definedKeys.length === 1 &&
    definedKeys[0] === 'available' &&
    typeof patch.available === 'boolean';

  try {
    if (isAvailabilityOnly) {
      await updateDoc(doc(db, 'listings', safeId), {
        available: patch.available,
        updatedAt: serverTimestamp(),
      });
      return;
    }

    const existingSnap = await getDoc(doc(db, 'listings', safeId));
    const existingData = existingSnap.exists() ? existingSnap.data() : {};
    const mergedDraft = {
      ...(existingData as Listing),
      ...patch,
      id: safeId,
      ownerId: ownerUid,
      legalConfirmed: true,
    };
    const sanitized = sanitizeListingPayload(mergedDraft, ownerUid);
    await updateDoc(doc(db, 'listings', safeId), {
      district: sanitized.district,
      addressAr: sanitized.addressAr,
      addressFr: sanitized.addressFr,
      titleAr: sanitized.titleAr,
      titleFr: sanitized.titleFr,
      descriptionAr: sanitized.descriptionAr,
      descriptionFr: sanitized.descriptionFr,
      priceMAD: sanitized.priceMAD,
      rooms: sanitized.rooms,
      propertyType: sanitized.propertyType,
      amenities: sanitized.amenities,
      photos: sanitized.photos,
      videos: sanitized.videos,
      coordinates: sanitized.coordinates,
      contact: sanitized.contact,
      available: sanitized.available,
      status: 'pending',
      rejectionReason: deleteField(),
      legalConfirmed: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteListingFirestore(id: string): Promise<void> {
  const safeId = sanitizeFirestoreId(id, 'ifri');
  const path = `listings/${safeId}`;
  try {
    await deleteDoc(doc(db, 'listings', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- Inquiries ----

export function subscribeStudentInquiriesFirestore(
  studentUid: string,
  onData: (inquiries: Inquiry[]) => void
): () => void {
  const path = 'inquiries';
  const q = query(collection(db, path), where('studentId', '==', studentUid));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => mapDocToInquiry(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeLandlordInquiriesFirestore(
  landlordUid: string,
  onData: (inquiries: Inquiry[]) => void
): () => void {
  const path = 'inquiries';
  const q = query(collection(db, path), where('landlordId', '==', landlordUid));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => mapDocToInquiry(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function createInquiryFirestore(input: {
  listingId: string;
  landlordId: string;
  studentId: string;
  studentName: string;
  studentPhone: string;
  studentEmail: string;
  moveInDate: string;
  message: string;
}): Promise<Inquiry> {
  const sanitized = sanitizeInquiryPayload({
    ...input,
    id: `inq-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  });
  const path = `inquiries/${sanitized.id}`;
  try {
    await setDoc(doc(db, 'inquiries', sanitized.id), {
      ...sanitized,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
  return {
    ...sanitized,
    createdAt: new Date().toISOString(),
  };
}

export async function markInquiryRepliedFirestore(inquiryId: string): Promise<void> {
  const safeId = sanitizeFirestoreId(inquiryId, 'inq');
  const path = `inquiries/${safeId}`;
  try {
    await updateDoc(doc(db, 'inquiries', safeId), {
      status: 'replied',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---- Secondary Safety Net: Atomic Public Report ----

export async function submitReportFirestore(
  listing: Listing,
  reason: string,
  reporterUid: string,
  reporterEmail: string
): Promise<{ revertedToPending: boolean; reportsCount: number }> {
  const safeListingId = sanitizeFirestoreId(listing.id, 'ifri');
  const reportId = sanitizeFirestoreId(
    `rep-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    'rep'
  );
  const path = `listings/${safeListingId}`;

  try {
    const listingSnap = await getDoc(doc(db, 'listings', safeListingId));
    if (!listingSnap.exists()) {
      throw new Error('Listing not found.');
    }
    const currentCount = Number(listingSnap.data().reportsCount || 0);
    const nextCount = currentCount + 1;
    const revertedToPending = nextCount >= 3;

    const batch = writeBatch(db);
    batch.set(doc(db, 'listingReports', reportId), {
      id: reportId,
      listingId: safeListingId,
      reporterId: sanitizeFirestoreId(reporterUid, 'usr'),
      reporterEmail: clampString(reporterEmail, BLUEPRINT_LIMITS.EMAIL_MAX, 'user@ifri.ma'),
      reason: clampString(reason, BLUEPRINT_LIMITS.REPORT_REASON_MAX, 'Inappropriate content'),
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'listings', safeListingId), {
      reportsCount: nextCount,
      lastReportedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      status: revertedToPending ? 'pending' : 'approved',
    });
    await batch.commit();
    return { revertedToPending, reportsCount: nextCount };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---- Admin Moderation Queue & Actions ----

export async function fetchAdminDashboardFirestore(
  statusFilter: ModerationStatus | 'all'
): Promise<{
  listings: Listing[];
  reports: ListingReport[];
  blockedUsers: BlockedUserRecord[];
  counts: { pending: number; approved: number; rejected: number };
}> {
  try {
    const [listingsSnap, reportsSnap, blockedSnap] = await Promise.all([
      getDocs(collection(db, 'listings')),
      getDocs(collection(db, 'listingReports')),
      getDocs(collection(db, 'blockedUsers')),
    ]);

    const allListings = listingsSnap.docs
      .map((d) => mapDocToListing(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    // Hydrate uploader emails for Admin inspection from isolated PII subcollection
    const uniqueOwnerIds = Array.from(new Set(allListings.map((l) => l.ownerId).filter(Boolean)));
    const emailByOwnerId = new Map<string, string>();
    await Promise.all(
      uniqueOwnerIds.map(async (uid) => {
        try {
          const privSnap = await getDoc(doc(db, 'users', uid, 'private', 'info'));
          if (privSnap.exists() && typeof privSnap.data().email === 'string') {
            emailByOwnerId.set(uid, privSnap.data().email);
          }
        } catch {
          // Ignore missing private doc for legacy records
        }
      })
    );

    const enrichedListings = allListings.map((l) => ({
      ...l,
      ownerEmail: emailByOwnerId.get(l.ownerId) || l.contact.email || undefined,
    }));

    const filteredListings =
      statusFilter === 'all'
        ? enrichedListings
        : enrichedListings.filter((l) => l.status === statusFilter);

    const reports: ListingReport[] = reportsSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          listingId: String(data.listingId || ''),
          reason: String(data.reason || ''),
          reporterEmail: typeof data.reporterEmail === 'string' ? data.reporterEmail : undefined,
          createdAt: timestampToIso(data.createdAt),
        };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const blockedUsers: BlockedUserRecord[] = blockedSnap.docs.map((d) => {
      const data = d.data();
      return {
        userId: String(data.userId || d.id),
        email: String(data.email || d.id),
        reason: typeof data.reason === 'string' ? data.reason : undefined,
        blockedAt: timestampToIso(data.blockedAt),
      };
    });

    return {
      listings: filteredListings,
      reports,
      blockedUsers,
      counts: {
        pending: enrichedListings.filter((l) => l.status === 'pending').length,
        approved: enrichedListings.filter((l) => l.status === 'approved').length,
        rejected: enrichedListings.filter((l) => l.status === 'rejected').length,
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'listings');
  }
}

export async function adminApproveListingFirestore(id: string): Promise<void> {
  const safeId = sanitizeFirestoreId(id, 'ifri');
  const path = `listings/${safeId}`;
  try {
    await updateDoc(doc(db, 'listings', safeId), {
      status: 'approved',
      rejectionReason: deleteField(),
      reportsCount: 0,
      moderatedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminRejectListingFirestore(id: string, reason: string): Promise<void> {
  const safeId = sanitizeFirestoreId(id, 'ifri');
  const path = `listings/${safeId}`;
  try {
    await updateDoc(doc(db, 'listings', safeId), {
      status: 'rejected',
      rejectionReason: clampString(reason, BLUEPRINT_LIMITS.REJECTION_REASON_MAX, 'Policy violation'),
      moderatedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminDeleteAndBanFirestore(
  listing: Listing,
  options: { blockUser: boolean; reason?: string }
): Promise<void> {
  const safeId = sanitizeFirestoreId(listing.id, 'ifri');
  const path = `listings/${safeId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'listings', safeId));

    // Delete associated report records
    const reportsSnap = await getDocs(
      query(collection(db, 'listingReports'), where('listingId', '==', safeId))
    );
    for (const rep of reportsSnap.docs) {
      batch.delete(rep.ref);
    }

    if (options.blockUser && listing.ownerId) {
      const safeOwnerId = sanitizeFirestoreId(listing.ownerId, 'usr');
      batch.set(doc(db, 'blockedUsers', safeOwnerId), {
        userId: safeOwnerId,
        email: clampString(
          listing.ownerEmail || listing.contact?.email || safeOwnerId,
          BLUEPRINT_LIMITS.EMAIL_MAX
        ),
        reason: clampString(options.reason, 300, 'Deleted by admin moderation'),
        blockedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminUnblockUserFirestore(blockId: string): Promise<void> {
  const safeId = sanitizeFirestoreId(blockId, 'usr');
  const path = `blockedUsers/${safeId}`;
  try {
    await deleteDoc(doc(db, 'blockedUsers', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminCreateStarterTemplatesFirestore(
  adminUid: string,
  adminName: string
): Promise<number> {
  const templates: Array<
    Omit<Listing, 'status' | 'rejectionReason' | 'reportsCount' | 'createdAt' | 'moderatedAt'>
  > = [
    {
      id: `ifri-starter-fste-${Date.now()}`,
      ownerId: adminUid,
      ownerName: adminName,
      city: 'Errachidia',
      district: 'pres_fste',
      addressAr: 'تجزئة أولاد الحاج، قرب كلية العلوم والتقنيات بالرشيدية',
      addressFr: 'Lotissement Oulad El Haj, près de la FSTE Errachidia',
      titleAr: 'ستوديو هادئ ومجهز قرب كلية العلوم والتقنيات (FSTE)',
      titleFr: 'Studio équipé proche de la Faculté des Sciences et Techniques (FSTE)',
      descriptionAr:
        'ستوديو مشمس مناسب لطالب أو طالبين على بعد دقائق مشيًا من كلية العلوم والتقنيات، يضم سريرًا ومكتب دراسة ومطبخًا صغيرًا وإنترنت Wi-Fi وسخان ماء.',
      descriptionFr:
        'Studio lumineux adapté à 1 ou 2 étudiants à quelques minutes à pied de la FSTE, équipé de Wi-Fi, chauffe-eau, kitchenette et bureau d’étude.',
      priceMAD: 1350,
      rooms: 1,
      propertyType: 'studio',
      amenities: ['wifi', 'water_heater', 'furnished', 'kitchen', 'near_university'],
      photos: [],
      videos: [],
      coordinates: { lat: 31.9388, lng: -4.4552 },
      contact: {
        contactName: adminName,
        phone: '0661-000-000',
        whatsapp: '0661-000-000',
        email: 'lhcenoukhwawou500@gmail.com',
        sharePhone: false,
        shareWhatsapp: false,
        shareEmail: true,
        preferredHoursAr: '09:00 - 19:00',
        preferredHoursFr: '09:00 - 19:00',
      },
      available: true,
      legalConfirmed: true,
    },
    {
      id: `ifri-starter-mohammadi-${Date.now() + 1}`,
      ownerId: adminUid,
      ownerName: adminName,
      city: 'Errachidia',
      district: 'hay_mohammadi',
      addressAr: 'الحي المحمدي، قرب المحطة الطرقية والخدمات',
      addressFr: 'Hay Mohammadi, proche gare routière et commerces',
      titleAr: 'شقة عائلية أو للطلبة من غرفتين بالحي المحمدي',
      titleFr: 'Appartement 2 chambres à Hay Mohammadi Errachidia',
      descriptionAr:
        'شقة واسعة من غرفتين وصالون في الحي المحمدي بالرشيدية، قريبة من المواصلات والمتاجر، مجهزة بمكيف هواء ومطبخ وغسالة ملابس.',
      descriptionFr:
        'Appartement spacieux de 2 chambres et salon à Hay Mohammadi, proche des transports et commerces, avec climatisation, cuisine équipée et machine à laver.',
      priceMAD: 2100,
      rooms: 2,
      propertyType: 'apartment',
      amenities: ['wifi', 'ac', 'water_heater', 'kitchen', 'washing_machine'],
      photos: [],
      videos: [],
      coordinates: { lat: 31.9355, lng: -4.4215 },
      contact: {
        contactName: adminName,
        phone: '0661-000-000',
        whatsapp: '0661-000-000',
        email: 'lhcenoukhwawou500@gmail.com',
        sharePhone: false,
        shareWhatsapp: false,
        shareEmail: true,
        preferredHoursAr: '10:00 - 20:00',
        preferredHoursFr: '10:00 - 20:00',
      },
      available: true,
      legalConfirmed: true,
    },
    {
      id: `ifri-starter-boutalamine-${Date.now() + 2}`,
      ownerId: adminUid,
      ownerName: adminName,
      city: 'Errachidia',
      district: 'boutalamine',
      addressAr: 'حي بوتلامين، قرب المركز الاستشفائي مولاي علي الشريف',
      addressFr: 'Quartier Boutalamine, près CHU Moulay Ali Cherif',
      titleAr: 'غرفة مستقلة هادئة في بوتلامين للطلبة والمتدربين',
      titleFr: 'Chambre individuelle calme à Boutalamine',
      descriptionAr:
        'غرفة مستقلة ونظيفة في حي بوتلامين الهادئ بالرشيدية، قريبة من المستشفى الجهوي ووسائل النقل، مع إنترنت وسخان ماء ومطبخ مشترك.',
      descriptionFr:
        'Chambre individuelle calme et propre à Boutalamine, proche du CHU Moulay Ali Cherif et des transports, avec Wi-Fi et chauffe-eau.',
      priceMAD: 850,
      rooms: 1,
      propertyType: 'room',
      amenities: ['wifi', 'water_heater', 'furnished', 'kitchen'],
      photos: [],
      videos: [],
      coordinates: { lat: 31.922, lng: -4.419 },
      contact: {
        contactName: adminName,
        phone: '0661-000-000',
        whatsapp: '0661-000-000',
        email: 'lhcenoukhwawou500@gmail.com',
        sharePhone: false,
        shareWhatsapp: false,
        shareEmail: true,
        preferredHoursAr: '09:00 - 18:00',
        preferredHoursFr: '09:00 - 18:00',
      },
      available: true,
      legalConfirmed: true,
    },
  ];

  for (const tpl of templates) {
    await createListingFirestore(tpl, adminUid);
  }
  return templates.length;
}
