import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { auth } from './firebase';
import {
  createInquiryFirestore,
  createListingFirestore,
  deleteListingFirestore,
  markInquiryRepliedFirestore,
  signOutFirebaseUser,
  submitReportFirestore,
  subscribeLandlordInquiriesFirestore,
  subscribeOwnerListingsFirestore,
  subscribePublicApprovedListingsFirestore,
  subscribeStudentInquiriesFirestore,
  subscribeUserFavoritesFirestore,
  syncFirebaseUserProfile,
  toggleFavoriteFirestore,
  updateListingFirestore,
} from './services/firestoreService';
import { TRANSLATIONS } from './i18n/translations';
import {
  Inquiry,
  Language,
  Listing,
  PageView,
  SearchFilters,
  User,
  UserRole,
} from './types/housing';
import {
  checkUserBlockedOnServer,
  createListingOnServer,
  deleteListingOnServer,
  fetchOwnerListings,
  fetchPublicListings,
  loadCurrentUser,
  loadFavorites,
  loadInquiries,
  loadLanguage,
  loadUsers,
  persistCurrentUser,
  persistFavorites,
  persistInquiries,
  persistLanguage,
  persistUsers,
  reportListingOnServer,
  updateListingOnServer,
} from './services/integrationHooks';
import { DEFAULT_FILTERS, filterPublicApprovedListings } from './utils/listings';
import { TopBar } from './components/TopBar';
import { HomeView } from './components/HomeView';
import { SearchView } from './components/SearchView';
import { PropertyDetailView } from './components/PropertyDetailView';
import { AuthView } from './components/AuthView';
import { AuthGateView } from './components/AuthGateView';
import { StudentDashboardView } from './components/StudentDashboardView';
import { LandlordDashboardView } from './components/LandlordDashboardView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { DirectorProfileModal } from './components/DirectorProfileModal';
import { TermsPrivacyModal } from './components/TermsPrivacyModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OfflineIndicator } from './components/OfflineIndicator';

export default function App() {
  const [lang, setLang] = useState<Language>(() => loadLanguage());
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.location.pathname === '/admin'
  );
  const [page, setPage] = useState<PageView>('home');
  const [selectedListingId, setSelectedListingId] = useState<string | null>(null);
  const [previousPage, setPreviousPage] = useState<PageView>('search');
  const [revertedNoticeText, setRevertedNoticeText] = useState<string>('');

  // Strictly separated: serverPublicListings + firestorePublicListings hold ONLY approved listings;
  // ownerListings holds the signed-in owner's pending/approved/rejected listings.
  const [serverPublicListings, setServerPublicListings] = useState<Listing[]>([]);
  const [firestorePublicListings, setFirestorePublicListings] = useState<Listing[]>([]);
  const [serverOwnerListings, setServerOwnerListings] = useState<Listing[]>([]);
  const [firestoreOwnerListings, setFirestoreOwnerListings] = useState<Listing[]>([]);
  const [ownerBlocked, setOwnerBlocked] = useState(false);

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [termsOpen, setTermsOpen] = useState(false);

  const [inquiries, setInquiries] = useState<Inquiry[]>(() => loadInquiries());
  const [firestoreInquiries, setFirestoreInquiries] = useState<Inquiry[]>([]);
  const [users, setUsers] = useState<User[]>(() => loadUsers());
  const [currentUser, setCurrentUser] = useState<User | null>(() => loadCurrentUser());
  const [favorites, setFavorites] = useState<string[]>(() => loadFavorites());
  const [filters, setFilters] = useState<SearchFilters>(DEFAULT_FILTERS);
  const [directorOpen, setDirectorOpen] = useState(false);
  const [preferredRole, setPreferredRole] = useState<UserRole | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'forgot-password'>('login');
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);
  const [passwordResetNotice, setPasswordResetNotice] = useState('');

  const t = TRANSLATIONS[lang];

  const publicListings = useMemo(() => {
    const map = new Map<string, Listing>();
    for (const item of firestorePublicListings) {
      map.set(item.id, item);
    }
    for (const item of serverPublicListings) {
      if (!map.has(item.id)) map.set(item.id, item);
    }
    return filterPublicApprovedListings(Array.from(map.values())).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [firestorePublicListings, serverPublicListings]);

  const ownerListings = useMemo(() => {
    const map = new Map<string, Listing>();
    for (const item of firestoreOwnerListings) {
      map.set(item.id, item);
    }
    for (const item of serverOwnerListings) {
      if (!map.has(item.id)) map.set(item.id, item);
    }
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [firestoreOwnerListings, serverOwnerListings]);

  const activeInquiries = useMemo(() => {
    if (!firebaseUser) return inquiries;
    const map = new Map<string, Inquiry>();
    for (const item of firestoreInquiries) {
      map.set(item.id, item);
    }
    for (const item of inquiries) {
      if (!map.has(item.id)) map.set(item.id, item);
    }
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [firebaseUser, firestoreInquiries, inquiries]);

  const refreshPublicListings = useCallback(async () => {
    const approved = await fetchPublicListings();
    setServerPublicListings(filterPublicApprovedListings(approved));
  }, []);

  const refreshOwnerListings = useCallback(async (user: User | null) => {
    if (!user) {
      setServerOwnerListings([]);
      setOwnerBlocked(false);
      return;
    }
    const result = await fetchOwnerListings(user.id, user.email);
    setServerOwnerListings(result.listings);
    setOwnerBlocked(result.blocked);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      setAuthReady(true);
      if (fbUser) {
        try {
          const synced = await syncFirebaseUserProfile(fbUser);
          if (synced.ok) {
            setCurrentUser(synced.user);
            setPreferredRole(synced.user.role);
          } else if (synced.blocked) {
            setOwnerBlocked(true);
            setCurrentUser(null);
          }
        } catch {
          // Keep existing user state if offline
        }
      }
    });
    return () => unsub();
  }, []);

  // Attach Firestore real-time listeners ONLY when auth is ready and Firebase user is signed in
  useEffect(() => {
    if (!authReady || !firebaseUser) {
      setFirestorePublicListings([]);
      setFirestoreOwnerListings([]);
      setFirestoreInquiries([]);
      return;
    }
    const unsubPublic = subscribePublicApprovedListingsFirestore(setFirestorePublicListings);
    const unsubOwner = subscribeOwnerListingsFirestore(
      firebaseUser.uid,
      setFirestoreOwnerListings
    );
    const unsubFavs = subscribeUserFavoritesFirestore(firebaseUser.uid, setFavorites);
    const unsubStudentInq = subscribeStudentInquiriesFirestore(firebaseUser.uid, (list) => {
      setFirestoreInquiries((prev) => {
        const other = prev.filter((i) => i.landlordId === firebaseUser.uid && i.studentId !== firebaseUser.uid);
        return [...list, ...other];
      });
    });
    const unsubLandlordInq = subscribeLandlordInquiriesFirestore(firebaseUser.uid, (list) => {
      setFirestoreInquiries((prev) => {
        const other = prev.filter((i) => i.studentId === firebaseUser.uid && i.landlordId !== firebaseUser.uid);
        return [...other, ...list];
      });
    });

    return () => {
      unsubPublic();
      unsubOwner();
      unsubFavs();
      unsubStudentInq();
      unsubLandlordInq();
    };
  }, [authReady, firebaseUser]);

  useEffect(() => {
    void refreshPublicListings();
  }, [refreshPublicListings]);

  useEffect(() => {
    void refreshOwnerListings(currentUser);
  }, [currentUser, refreshOwnerListings]);

  useEffect(() => {
    if (!currentUser) return;
    let active = true;
    void checkUserBlockedOnServer(currentUser.email, currentUser.id).then((blocked) => {
      if (active && blocked) {
        setOwnerBlocked(true);
      }
    });
    return () => {
      active = false;
    };
  }, [currentUser]);

  useEffect(() => {
    const handlePopState = () => {
      setIsAdminRoute(window.location.pathname === '/admin');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    const handleQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
  }, []);

  // Sync HTML lang and dir attributes whenever language changes
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    persistLanguage(lang);
  }, [lang]);

  useEffect(() => {
    persistInquiries(inquiries);
  }, [inquiries]);

  useEffect(() => {
    persistUsers(users);
  }, [users]);

  useEffect(() => {
    persistCurrentUser(currentUser);
  }, [currentUser]);

  useEffect(() => {
    persistFavorites(favorites);
  }, [favorites]);

  const goToAdmin = () => {
    if (window.location.pathname !== '/admin') {
      window.history.pushState({}, '', '/admin');
    }
    setIsAdminRoute(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const exitAdmin = () => {
    if (window.location.pathname === '/admin') {
      window.history.pushState({}, '', '/');
    }
    setIsAdminRoute(false);
    void refreshPublicListings();
    void refreshOwnerListings(currentUser);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigate = (nextPage: PageView) => {
    if (nextPage === 'admin') {
      goToAdmin();
      return;
    }

    let resolvedPage = nextPage;
    if (currentUser?.role === 'student' && nextPage === 'landlord-dashboard') {
      resolvedPage = 'student-dashboard';
    } else if (currentUser?.role === 'landlord' && nextPage === 'student-dashboard') {
      resolvedPage = 'landlord-dashboard';
    }

    if (resolvedPage === 'home' && !currentUser) {
      setPreferredRole(null);
    } else if (resolvedPage === 'student-dashboard') {
      setPreferredRole('student');
    } else if (resolvedPage === 'landlord-dashboard') {
      setPreferredRole('landlord');
    }

    if (resolvedPage !== 'login') {
      setPasswordResetNotice('');
    }
    if (resolvedPage !== 'detail') {
      setRevertedNoticeText('');
    }
    setPage(resolvedPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleLanguage = () => {
    setLang((prev) => (prev === 'ar' ? 'fr' : 'ar'));
  };

  const handleSearchSubmit = (partial: Partial<SearchFilters>) => {
    setFilters({ ...DEFAULT_FILTERS, ...partial });
    navigate('search');
  };

  const handleSelectListing = (id: string) => {
    setPreviousPage(page === 'detail' ? 'search' : page);
    setSelectedListingId(id);
    setRevertedNoticeText('');
    navigate('detail');
  };

  const handleToggleSave = (id: string) => {
    const shouldSave = !favorites.includes(id);
    setFavorites((prev) =>
      shouldSave ? [...prev, id] : prev.filter((item) => item !== id)
    );
    if (firebaseUser) {
      void toggleFavoriteFirestore(firebaseUser.uid, id, shouldSave);
    }
  };

  const handleSendInquiry = async (payload: {
    listingId: string;
    studentName: string;
    studentPhone: string;
    studentEmail: string;
    moveInDate: string;
    message: string;
  }) => {
    const targetListing = publicListings.find((l) => l.id === payload.listingId);
    const isFirestoreListing = firestorePublicListings.some((l) => l.id === payload.listingId);
    if (firebaseUser && isFirestoreListing && targetListing) {
      await createInquiryFirestore({
        ...payload,
        landlordId: targetListing.ownerId,
        studentId: firebaseUser.uid,
      });
      return;
    }

    const newInquiry: Inquiry = {
      id: `inq-${Date.now()}`,
      listingId: payload.listingId,
      landlordId: targetListing?.ownerId,
      studentId: currentUser?.id || 'guest-student',
      studentName: payload.studentName,
      studentPhone: payload.studentPhone,
      studentEmail: payload.studentEmail,
      moveInDate: payload.moveInDate,
      message: payload.message,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    setInquiries((prev) => [newInquiry, ...prev]);
  };

  const handleAuthSuccess = (user: User, isNewAccount: boolean) => {
    if (isNewAccount) {
      setUsers((prev) => [...prev, user]);
    } else {
      setUsers((prev) => prev.map((item) => (item.id === user.id ? user : item)));
    }
    setPasswordResetNotice('');
    setCurrentUser(user);
    setPreferredRole(user.role);
    setAuthMode('login');
    setPage('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetPassword = (email: string, passwordHash: string, role: UserRole) => {
    const normalizedEmail = email.trim().toLowerCase();
    setUsers((prev) => {
      const existing = prev.find((u) => u.email.toLowerCase() === normalizedEmail);
      if (existing) {
        return prev.map((u) =>
          u.email.toLowerCase() === normalizedEmail
            ? { ...u, passwordHash, emailVerified: true }
            : u
        );
      }
      const recoveredUser: User = {
        id: `user-${Date.now()}`,
        name: normalizedEmail.split('@')[0],
        email: normalizedEmail,
        emailVerified: true,
        phone: '0660-000-000',
        role,
        passwordHash,
      };
      return [...prev, recoveredUser];
    });
    setPasswordResetNotice(t.auth.resetSuccess);
    setPreferredRole(role);
    setAuthMode('login');
    setPage('login');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = () => {
    void signOutFirebaseUser();
    setCurrentUser(null);
    setServerOwnerListings([]);
    setFirestoreOwnerListings([]);
    setFirestoreInquiries([]);
    setOwnerBlocked(false);
    setPreferredRole(null);
    setAuthMode('login');
    setPage('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCreateListing = async (
    draft: Omit<
      Listing,
      'status' | 'rejectionReason' | 'reportsCount' | 'createdAt' | 'moderatedAt'
    >
  ): Promise<{ ok: true; listing: Listing } | { ok: false; error: string }> => {
    if (firebaseUser) {
      if (ownerBlocked) {
        return { ok: false, error: t.moderation.accountBlockedError };
      }
      const created = await createListingFirestore(draft, firebaseUser.uid);
      return { ok: true, listing: created };
    }

    const res = await createListingOnServer(draft);
    if (!res.ok) {
      const msg =
        res.errorCode === 'user_blocked' ? t.moderation.accountBlockedError : res.error;
      if (res.errorCode === 'user_blocked') {
        setOwnerBlocked(true);
      }
      return { ok: false, error: msg };
    }
    await refreshOwnerListings(currentUser);
    return { ok: true, listing: res.listing };
  };

  const handleUpdateListing = async (
    id: string,
    patch: Partial<Listing>
  ): Promise<{ ok: true; listing: Listing } | { ok: false; error: string }> => {
    if (!currentUser) {
      return { ok: false, error: t.auth.accountGateTitle };
    }
    const isFsOwned = firestoreOwnerListings.some((l) => l.id === id);
    if (firebaseUser && isFsOwned) {
      await updateListingFirestore(id, firebaseUser.uid, patch);
      const existing = firestoreOwnerListings.find((l) => l.id === id);
      return {
        ok: true,
        listing: {
          ...(existing as Listing),
          ...patch,
          status:
            Object.keys(patch).length === 1 && 'available' in patch
              ? (existing?.status ?? 'pending')
              : 'pending',
        },
      };
    }

    const res = await updateListingOnServer(id, currentUser.id, currentUser.email, patch);
    if (!res.ok) {
      const msg =
        res.errorCode === 'user_blocked' ? t.moderation.accountBlockedError : res.error;
      return { ok: false, error: msg };
    }
    await Promise.all([refreshPublicListings(), refreshOwnerListings(currentUser)]);
    return { ok: true, listing: res.listing };
  };

  const handleDeleteListing = async (id: string) => {
    if (!currentUser) return;
    const isFsOwned = firestoreOwnerListings.some((l) => l.id === id);
    if (firebaseUser && isFsOwned) {
      await deleteListingFirestore(id);
    } else {
      await deleteListingOnServer(id, currentUser.id, currentUser.email);
    }
    setFavorites((prev) => prev.filter((fav) => fav !== id));
    await Promise.all([refreshPublicListings(), refreshOwnerListings(currentUser)]);
  };

  const handleReportListing = async (listingId: string, reason: string) => {
    const fsTarget = firestorePublicListings.find((l) => l.id === listingId);
    if (firebaseUser && fsTarget) {
      const res = await submitReportFirestore(
        fsTarget,
        reason,
        firebaseUser.uid,
        firebaseUser.email || currentUser?.email || ''
      );
      if (res.revertedToPending) {
        setRevertedNoticeText(t.moderation.reportRevertedNotice);
      }
      return { ok: true, revertedToPending: res.revertedToPending, reportsCount: res.reportsCount };
    }

    const res = await reportListingOnServer(listingId, reason, currentUser?.email);
    if (res.ok && res.revertedToPending) {
      setRevertedNoticeText(t.moderation.reportRevertedNotice);
      await Promise.all([refreshPublicListings(), refreshOwnerListings(currentUser)]);
    }
    return res;
  };

  const handleMarkInquiryReplied = (id: string) => {
    if (firebaseUser && firestoreInquiries.some((i) => i.id === id)) {
      void markInquiryRepliedFirestore(id);
      return;
    }
    setInquiries((prev) =>
      prev.map((inq) => (inq.id === id ? { ...inq, status: 'replied' } : inq))
    );
  };

  // Protected /admin moderation route works independently of student/landlord gate
  if (isAdminRoute) {
    return (
      <ErrorBoundary lang={lang}>
        <AdminDashboardView
          lang={lang}
          t={t}
          onToggleLanguage={handleToggleLanguage}
          onExitAdmin={exitAdmin}
          onModerationMutated={async () => {
            await Promise.all([refreshPublicListings(), refreshOwnerListings(currentUser)]);
          }}
        />
      </ErrorBoundary>
    );
  }

  // Strictly ONLY approved listings may appear on public detail pages
  const activePublicListing = selectedListingId
    ? publicListings.find((l) => l.id === selectedListingId) ?? null
    : null;

  if (!currentUser) {
    return (
      <ErrorBoundary lang={lang}>
        <AuthGateView
          mode={authMode}
          lang={lang}
          t={t}
          users={users}
          defaultRole={preferredRole ?? 'student'}
          externalStatusMessage={passwordResetNotice}
          onToggleLanguage={handleToggleLanguage}
          onSwitchMode={(nextMode) => {
            if (nextMode !== 'login') {
              setPasswordResetNotice('');
            }
            setAuthMode(nextMode);
          }}
          onAuthSuccess={handleAuthSuccess}
          onResetPassword={handleResetPassword}
        />
        <OfflineIndicator t={t} />
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary lang={lang}>
      <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      <TopBar
        lang={lang}
        t={t}
        currentPage={page}
        user={currentUser}
        preferredRole={preferredRole}
        onNavigate={navigate}
        onToggleLanguage={handleToggleLanguage}
        onLogout={handleLogout}
        onOpenDirector={() => setDirectorOpen(true)}
        onOpenAdmin={goToAdmin}
      />
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <main className="flex-1">
        {page === 'home' && (
          <HomeView
            lang={lang}
            t={t}
            user={currentUser}
            listings={publicListings}
            favorites={favorites}
            onSearchSubmit={handleSearchSubmit}
            onSelectListing={handleSelectListing}
            onToggleSave={handleToggleSave}
            onGoPublish={() => navigate('landlord-dashboard')}
          />
        )}

        {page === 'search' && (
          <SearchView
            lang={lang}
            t={t}
            listings={publicListings}
            favorites={favorites}
            filters={filters}
            onUpdateFilters={setFilters}
            onSelectListing={handleSelectListing}
            onToggleSave={handleToggleSave}
          />
        )}

        {page === 'detail' && (
          activePublicListing ? (
            <PropertyDetailView
              listing={activePublicListing}
              lang={lang}
              t={t}
              isSaved={favorites.includes(activePublicListing.id)}
              currentUser={currentUser}
              onBack={() => navigate(previousPage)}
              onToggleSave={handleToggleSave}
              onSendInquiry={handleSendInquiry}
              onReportListing={handleReportListing}
            />
          ) : (
            <div className="max-w-xl mx-auto px-4 sm:px-6 py-16">
              <div
                data-testid="listing-unavailable-card"
                className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4"
              >
                <p className="text-sm font-semibold text-slate-800">
                  {revertedNoticeText || t.moderation.listingUnavailableNotice}
                </p>
                <button
                  type="button"
                  onClick={() => navigate('search')}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer"
                >
                  {t.detail.backToResults}
                </button>
              </div>
            </div>
          )
        )}

        {(page === 'login' || page === 'register' || page === 'forgot-password') && (
          <AuthView
            key={`${page}-${preferredRole ?? 'any'}`}
            mode={page}
            lang={lang}
            t={t}
            users={users}
            defaultRole={preferredRole ?? 'student'}
            externalStatusMessage={page === 'login' ? passwordResetNotice : ''}
            onSwitchMode={(nextMode) => navigate(nextMode)}
            onAuthSuccess={handleAuthSuccess}
            onResetPassword={handleResetPassword}
          />
        )}

        {page === 'student-dashboard' && (
          <StudentDashboardView
            lang={lang}
            t={t}
            user={currentUser}
            listings={publicListings}
            favorites={favorites}
            inquiries={activeInquiries}
            onSelectListing={handleSelectListing}
            onToggleSave={handleToggleSave}
            onExploreSearch={() => navigate('search')}
            onGoAuth={(mode) => {
              setPreferredRole('student');
              navigate(mode);
            }}
          />
        )}

        {page === 'landlord-dashboard' && (
          <LandlordDashboardView
            lang={lang}
            t={t}
            user={currentUser}
            listings={ownerListings}
            isBlocked={ownerBlocked}
            inquiries={activeInquiries}
            onCreateListing={handleCreateListing}
            onUpdateListing={handleUpdateListing}
            onDeleteListing={handleDeleteListing}
            onSelectListing={handleSelectListing}
            onMarkInquiryReplied={handleMarkInquiryReplied}
            onGoAuth={(mode) => {
              setPreferredRole('landlord');
              navigate(mode);
            }}
          />
        )}
      </main>

      {/* Refined Footer */}
      <footer className="bg-white border-t border-slate-200 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            {/* Brand & Local Scope */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2.5">
                <span
                  dir="ltr"
                  className="font-[Georgia] text-lg tracking-tight text-teal-800 font-normal"
                >
                  IFRI | imteɣren
                </span>
                <span className="text-slate-300" aria-hidden="true">
                  ·
                </span>
                <span className="text-xs font-semibold text-slate-700">{t.cityFixed}</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-md">
                {t.footer.tagline}
              </p>
              <p className="text-xs font-semibold text-teal-800">{t.footer.scope}</p>
            </div>

            {/* Director Card Trigger */}
            <div className="flex md:justify-end shrink-0">
              <button
                type="button"
                onClick={() => setDirectorOpen(true)}
                data-testid="director-trigger-footer"
                aria-label={t.director.openAriaLabel}
                className="group inline-flex items-center gap-2.5 pe-3.5 ps-1.5 py-1 rounded-full bg-slate-100 hover:bg-teal-50 border border-slate-200 hover:border-teal-500/40 transition-all cursor-pointer"
              >
                <span className="w-8 h-8 rounded-full overflow-hidden ring-2 ring-amber-400/70 bg-[#FDF8F1] shrink-0">
                  <img
                    src="/assets/aistudio/WhatsApp_Image_2026-11-28_at_16.39.00_3bb89fba.jpeg"
                    alt=""
                    className="w-full h-full object-cover object-[50%_40%]"
                  />
                </span>
                <span className="text-xs font-bold text-slate-800 group-hover:text-teal-800 transition-colors">
                  {t.director.roleBadge}
                </span>
              </button>
            </div>
          </div>

          {/* Bottom Legal Bar */}
          <div className="pt-6 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
            <span>{t.footer.rights}</span>
            <button
              type="button"
              onClick={() => setTermsOpen(true)}
              data-testid="footer-terms-btn"
              className="font-semibold text-teal-800 hover:underline cursor-pointer"
            >
              {t.footer.termsLink}
            </button>
          </div>
        </div>
      </footer>

      <DirectorProfileModal
        open={directorOpen}
        lang={lang}
        t={t}
        onClose={() => setDirectorOpen(false)}
      />

      <TermsPrivacyModal
        open={termsOpen}
        lang={lang}
        t={t}
        onClose={() => setTermsOpen(false)}
      />
      <OfflineIndicator t={t} />
      </div>
    </ErrorBoundary>
  );
}
