import { useCallback, useEffect, useState } from 'react';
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

export default function App() {
  const [lang, setLang] = useState<Language>(() => loadLanguage());
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.location.pathname === '/admin'
  );
  const [page, setPage] = useState<PageView>('home');
  const [selectedListingId, setSelectedListingId] = useState<string | null>(null);
  const [previousPage, setPreviousPage] = useState<PageView>('search');
  const [revertedNoticeText, setRevertedNoticeText] = useState<string>('');

  // Strictly separated: publicListings holds ONLY server-approved listings;
  // ownerListings holds the signed-in owner's pending/approved/rejected listings.
  const [publicListings, setPublicListings] = useState<Listing[]>([]);
  const [ownerListings, setOwnerListings] = useState<Listing[]>([]);
  const [ownerBlocked, setOwnerBlocked] = useState(false);

  const [inquiries, setInquiries] = useState<Inquiry[]>(() => loadInquiries());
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

  const refreshPublicListings = useCallback(async () => {
    const approved = await fetchPublicListings();
    setPublicListings(filterPublicApprovedListings(approved));
  }, []);

  const refreshOwnerListings = useCallback(async (user: User | null) => {
    if (!user) {
      setOwnerListings([]);
      setOwnerBlocked(false);
      return;
    }
    const result = await fetchOwnerListings(user.id, user.email);
    setOwnerListings(result.listings);
    setOwnerBlocked(result.blocked);
  }, []);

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
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSendInquiry = (payload: {
    listingId: string;
    studentName: string;
    studentPhone: string;
    studentEmail: string;
    moveInDate: string;
    message: string;
  }) => {
    const newInquiry: Inquiry = {
      id: `inq-${Date.now()}`,
      listingId: payload.listingId,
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
    setCurrentUser(null);
    setOwnerListings([]);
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
    await deleteListingOnServer(id, currentUser.id, currentUser.email);
    setFavorites((prev) => prev.filter((fav) => fav !== id));
    await Promise.all([refreshPublicListings(), refreshOwnerListings(currentUser)]);
  };

  const handleReportListing = async (listingId: string, reason: string) => {
    const res = await reportListingOnServer(listingId, reason, currentUser?.email);
    if (res.ok && res.revertedToPending) {
      setRevertedNoticeText(t.moderation.reportRevertedNotice);
      await Promise.all([refreshPublicListings(), refreshOwnerListings(currentUser)]);
    }
    return res;
  };

  const handleMarkInquiryReplied = (id: string) => {
    setInquiries((prev) =>
      prev.map((inq) => (inq.id === id ? { ...inq, status: 'replied' } : inq))
    );
  };

  // Protected /admin moderation route works independently of student/landlord gate
  if (isAdminRoute) {
    return (
      <AdminDashboardView
        lang={lang}
        t={t}
        onToggleLanguage={handleToggleLanguage}
        onExitAdmin={exitAdmin}
        onModerationMutated={async () => {
          await Promise.all([refreshPublicListings(), refreshOwnerListings(currentUser)]);
        }}
      />
    );
  }

  // Strictly ONLY approved listings may appear on public detail pages
  const activePublicListing = selectedListingId
    ? publicListings.find((l) => l.id === selectedListingId) ?? null
    : null;

  if (!currentUser) {
    return (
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
    );
  }

  return (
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
            inquiries={inquiries}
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
            inquiries={inquiries}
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
          <div className="pt-6 border-t border-slate-100 text-xs text-slate-500">
            <span>{t.footer.rights}</span>
          </div>
        </div>
      </footer>

      <DirectorProfileModal
        open={directorOpen}
        lang={lang}
        t={t}
        onClose={() => setDirectorOpen(false)}
      />
    </div>
  );
}
