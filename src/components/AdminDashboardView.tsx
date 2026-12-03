import { FormEvent, useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User as FirebaseUser } from 'firebase/auth';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Ban,
  CheckCircle2,
  Eye,
  EyeOff,
  Film,
  Globe,
  Image as ImageIcon,
  Lock,
  LogOut,
  MapPin,
  PlusCircle,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import { ADMIN_OWNER_EMAIL, auth, googleProvider } from '../firebase';
import {
  adminApproveListingFirestore,
  adminCreateStarterTemplatesFirestore,
  adminDeleteAndBanFirestore,
  adminRejectListingFirestore,
  adminUnblockUserFirestore,
  fetchAdminDashboardFirestore,
} from '../services/firestoreService';
import {
  BlockedUserRecord,
  Language,
  Listing,
  ListingReport,
  ModerationStatus,
} from '../types/housing';
import { Translations } from '../i18n/translations';
import {
  formatPriceMAD,
  getDistrictLabel,
  getLocalizedListingText,
} from '../utils/listings';
import { VideoWalkthroughPlayer } from './VideoWalkthroughPlayer';

interface AdminDashboardViewProps {
  lang: Language;
  t: Translations;
  onToggleLanguage: () => void;
  onExitAdmin: () => void;
  onModerationMutated: () => Promise<void> | void;
}

interface AdminSessionStatus {
  configured: boolean;
  mode: 'env' | 'claimed' | 'unclaimed';
  authenticated: boolean;
  adminEmail: string;
}

type AdminTab = ModerationStatus | 'blocked';

export function AdminDashboardView({
  lang,
  t,
  onToggleLanguage,
  onExitAdmin,
  onModerationMutated,
}: AdminDashboardViewProps) {
  // Token kept strictly in React memory (never persisted in localStorage/sessionStorage)
  const [adminToken, setAdminToken] = useState<string>('');
  const [firebaseAdminUser, setFirebaseAdminUser] = useState<FirebaseUser | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [sessionStatus, setSessionStatus] = useState<AdminSessionStatus | null>(null);

  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('pending');
  const [listings, setListings] = useState<Listing[]>([]);
  const [firestoreIds, setFirestoreIds] = useState<Set<string>>(new Set());
  const [reports, setReports] = useState<ListingReport[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<BlockedUserRecord[]>([]);
  const [counts, setCounts] = useState({ pending: 0, approved: 0, rejected: 0 });
  const [queueLoading, setQueueLoading] = useState(false);
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [seedingStarters, setSeedingStarters] = useState(false);

  // Per-listing interactive state (reject reason drawer, delete & ban confirmation, gallery lightbox)
  const [rejectOpenId, setRejectOpenId] = useState<string | null>(null);
  const [rejectReasonMap, setRejectReasonMap] = useState<Record<string, string>>({});
  const [deleteOpenId, setDeleteOpenId] = useState<string | null>(null);
  const [banUserMap, setBanUserMap] = useState<Record<string, boolean>>({});
  const [activePhotoMap, setActivePhotoMap] = useState<Record<string, number>>({});
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const BackIcon = lang === 'ar' ? ArrowRight : ArrowLeft;
  const isGoogleAdmin = Boolean(
    firebaseAdminUser &&
      firebaseAdminUser.emailVerified &&
      firebaseAdminUser.email?.toLowerCase() === ADMIN_OWNER_EMAIL.toLowerCase()
  );
  const isAuthenticatedAdmin = Boolean((adminToken && sessionStatus?.authenticated) || isGoogleAdmin);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      setFirebaseAdminUser(fbUser);
    });
    return () => unsub();
  }, []);

  const fetchSessionStatus = useCallback(async (token: string) => {
    setStatusLoading(true);
    try {
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch('/api/admin/session-status', { headers });
      const data = (await res.json()) as AdminSessionStatus & { ok?: boolean };
      setSessionStatus(data);
      if (data.adminEmail) {
        setEmailInput((prev) => prev || data.adminEmail);
      }
      if (!data.authenticated && token) {
        setAdminToken('');
      }
    } catch {
      setSessionStatus(null);
    } finally {
      setStatusLoading(false);
    }
  }, []);

  const fetchQueue = useCallback(
    async (token: string, googleAdmin: boolean, tab: AdminTab) => {
      if (!token && !googleAdmin) return;
      setQueueLoading(true);
      setActionError('');
      try {
        const statusParam = tab === 'blocked' ? 'all' : tab;
        let combinedListings: Listing[] = [];
        let combinedReports: ListingReport[] = [];
        let combinedBlocked: BlockedUserRecord[] = [];
        const fsIdSet = new Set<string>();
        const countsAcc = { pending: 0, approved: 0, rejected: 0 };

        if (googleAdmin) {
          const fsData = await fetchAdminDashboardFirestore(statusParam);
          fsData.listings.forEach((l) => fsIdSet.add(l.id));
          combinedListings = [...fsData.listings];
          combinedReports = [...fsData.reports];
          combinedBlocked = [...fsData.blockedUsers];
          countsAcc.pending += fsData.counts.pending;
          countsAcc.approved += fsData.counts.approved;
          countsAcc.rejected += fsData.counts.rejected;
        }

        if (token) {
          const res = await fetch(`/api/admin/queue?status=${statusParam}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.status === 401) {
            setAdminToken('');
            await fetchSessionStatus('');
          } else {
            const data = (await res.json()) as {
              ok?: boolean;
              listings?: Listing[];
              reports?: ListingReport[];
              blockedUsers?: BlockedUserRecord[];
              counts?: { pending: number; approved: number; rejected: number };
            };
            if (data.ok) {
              const seenIds = new Set(combinedListings.map((l) => l.id));
              (data.listings || []).forEach((l) => {
                if (!seenIds.has(l.id)) combinedListings.push(l);
              });
              combinedReports = [...combinedReports, ...(data.reports || [])];
              const seenBlocked = new Set(combinedBlocked.map((b) => b.email.toLowerCase()));
              (data.blockedUsers || []).forEach((b) => {
                if (!seenBlocked.has(b.email.toLowerCase())) combinedBlocked.push(b);
              });
              if (data.counts && !googleAdmin) {
                countsAcc.pending = data.counts.pending;
                countsAcc.approved = data.counts.approved;
                countsAcc.rejected = data.counts.rejected;
              }
            }
          }
        }

        setFirestoreIds(fsIdSet);
        setListings(combinedListings);
        setReports(combinedReports);
        setBlockedUsers(combinedBlocked);
        setCounts(countsAcc);
      } catch {
        setActionError('Failed to load moderation queue.');
      } finally {
        setQueueLoading(false);
      }
    },
    [fetchSessionStatus]
  );

  useEffect(() => {
    void fetchSessionStatus(adminToken);
  }, [fetchSessionStatus, adminToken]);

  useEffect(() => {
    if (isAuthenticatedAdmin) {
      void fetchQueue(adminToken, isGoogleAdmin, activeTab);
    }
  }, [adminToken, isGoogleAdmin, isAuthenticatedAdmin, activeTab, fetchQueue]);

  const handleClaimAdmin = async (e: FormEvent) => {
    e.preventDefault();
    if (authSubmitting) return;
    setAuthError('');
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        token?: string;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.token) {
        setAuthError(data.error || 'Could not configure admin password.');
        return;
      }
      setPasswordInput('');
      setAdminToken(data.token);
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleAdminLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (authSubmitting) return;
    setAuthError('');
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailInput, password: passwordInput }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        token?: string;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.token) {
        setAuthError(data.error || 'Invalid credentials.');
        return;
      }
      setPasswordInput('');
      setAdminToken(data.token);
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleGoogleAdminLogin = async () => {
    if (authSubmitting) return;
    setAuthError('');
    setAuthSubmitting(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (
        !cred.user.emailVerified ||
        cred.user.email?.toLowerCase() !== ADMIN_OWNER_EMAIL.toLowerCase()
      ) {
        await signOut(auth).catch(() => {});
        setAuthError(t.moderation.adminLoginSubtitle);
        return;
      }
      setFirebaseAdminUser(cred.user);
    } catch {
      setAuthError(t.auth.googlePopupError);
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleAdminLogout = async () => {
    if (adminToken) {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      }).catch(() => {});
    }
    if (isGoogleAdmin) {
      await signOut(auth).catch(() => {});
    }
    setAdminToken('');
    setListings([]);
    setActionSuccess('');
  };

  const notifyModerationEmail = async (
    id: string,
    status: 'approved' | 'rejected',
    reason?: string
  ) => {
    if (!adminToken) return;
    const item = listings.find((l) => l.id === id);
    if (!item?.ownerEmail) return;
    await fetch('/api/admin/notify-listing-status', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        to: item.ownerEmail,
        ownerName: item.contact?.contactName || item.ownerName || '',
        listingTitle: item.titleAr || item.titleFr,
        status,
        reason,
        lang,
      }),
    }).catch(() => {});
  };

  const handleApprove = async (id: string) => {
    if (!isAuthenticatedAdmin || busyId) return;
    setBusyId(id);
    setActionError('');
    setActionSuccess('');
    try {
      if (isGoogleAdmin && firestoreIds.has(id)) {
        await adminApproveListingFirestore(id);
        void notifyModerationEmail(id, 'approved');
      } else if (adminToken) {
        const res = await fetch(`/api/admin/listings/${encodeURIComponent(id)}/approve`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${adminToken}` },
        });
        const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
        if (!res.ok || !data.ok) {
          setActionError(data.error || 'Approval failed.');
          return;
        }
      }
      setActionSuccess(t.moderation.statusApproved);
      await fetchQueue(adminToken, isGoogleAdmin, activeTab);
      await onModerationMutated();
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (id: string) => {
    if (!isAuthenticatedAdmin || busyId) return;
    const reason = (rejectReasonMap[id] || '').trim();
    if (reason.length < 3) {
      setActionError(t.moderation.adminRejectReasonPlaceholder);
      return;
    }
    setBusyId(id);
    setActionError('');
    setActionSuccess('');
    try {
      if (isGoogleAdmin && firestoreIds.has(id)) {
        await adminRejectListingFirestore(id, reason);
        void notifyModerationEmail(id, 'rejected', reason);
      } else if (adminToken) {
        const res = await fetch(`/api/admin/listings/${encodeURIComponent(id)}/reject`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${adminToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ reason }),
        });
        const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
        if (!res.ok || !data.ok) {
          setActionError(data.error || 'Rejection failed.');
          return;
        }
      }
      setRejectOpenId(null);
      setActionSuccess(t.moderation.statusRejected);
      await fetchQueue(adminToken, isGoogleAdmin, activeTab);
      await onModerationMutated();
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteAndBan = async (id: string) => {
    if (!isAuthenticatedAdmin || busyId) return;
    const blockUser = banUserMap[id] ?? true;
    const targetListing = listings.find((l) => l.id === id);
    setBusyId(id);
    setActionError('');
    setActionSuccess('');
    try {
      if (isGoogleAdmin && firestoreIds.has(id) && targetListing) {
        await adminDeleteAndBanFirestore(targetListing, {
          blockUser,
          reason: 'Deleted by admin moderation',
        });
        if (adminToken) {
          const urls = [
            ...targetListing.photos,
            ...targetListing.videos.map((v) => v.url),
          ];
          if (urls.length > 0) {
            void fetch('/api/admin/cloudinary/destroy', {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${adminToken}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({ urls }),
            }).catch(() => {});
          }
        }
      }
      if (adminToken) {
        const res = await fetch(`/api/admin/listings/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${adminToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            blockUser,
            reason: 'Deleted by admin moderation',
          }),
        });
        if (!isGoogleAdmin && !res.ok) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          setActionError(data.error || 'Deletion failed.');
          return;
        }
      }
      setDeleteOpenId(null);
      setActionSuccess(t.landlordDash.deleteSuccess);
      await fetchQueue(adminToken, isGoogleAdmin, activeTab);
      await onModerationMutated();
    } finally {
      setBusyId(null);
    }
  };

  const handleUnblockUser = async (entry: BlockedUserRecord) => {
    if (!isAuthenticatedAdmin) return;
    if (isGoogleAdmin && entry.userId) {
      await adminUnblockUserFirestore(entry.userId);
    }
    if (adminToken) {
      await fetch('/api/admin/unblock-user', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: entry.email }),
      });
    }
    await fetchQueue(adminToken, isGoogleAdmin, activeTab);
  };

  const handleSeedStarterListings = async () => {
    if (!isGoogleAdmin || !firebaseAdminUser || seedingStarters) return;
    setSeedingStarters(true);
    setActionError('');
    try {
      await adminCreateStarterTemplatesFirestore(
        firebaseAdminUser.uid,
        firebaseAdminUser.displayName || 'LAHCEN OUKHOUAOU'
      );
      setActionSuccess(t.moderation.adminStarterSeedDone);
      setActiveTab('pending');
      await fetchQueue(adminToken, isGoogleAdmin, 'pending');
    } finally {
      setSeedingStarters(false);
    }
  };

  return (
    <div
      data-testid="admin-moderation-page"
      className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900"
    >
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onExitAdmin}
              data-testid="admin-back-to-site"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              <BackIcon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.moderation.adminBackToSite}</span>
            </button>
            <div className="hidden sm:flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <ShieldCheck className="w-4 h-4 text-teal-700" aria-hidden="true" />
              <span>{t.moderation.adminTitle}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onToggleLanguage}
              data-testid="admin-lang-toggle-btn"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
              <span>{t.langToggleLabel}</span>
            </button>

            {isAuthenticatedAdmin && (
              <button
                type="button"
                onClick={handleAdminLogout}
                data-testid="admin-logout-btn"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.moderation.adminLogoutBtn}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {statusLoading ? (
          <div className="max-w-md mx-auto bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-600">
            {t.search.loadingMessage}
          </div>
        ) : !isAuthenticatedAdmin ? (
          /* Protected Admin Gate: Google Admin OR First-Run Claim / Admin Login */
          <div className="max-w-md mx-auto bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
            <div className="space-y-2">
              <div className="w-11 h-11 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center">
                <Lock className="w-5 h-5 text-teal-700" aria-hidden="true" />
              </div>
              <h1 className="text-xl font-extrabold text-slate-900">
                {sessionStatus && !sessionStatus.configured
                  ? t.moderation.adminClaimTitle
                  : t.moderation.adminLoginTitle}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {sessionStatus && !sessionStatus.configured
                  ? t.moderation.adminClaimSubtitle
                  : t.moderation.adminLoginSubtitle}
              </p>
            </div>

            {authError && (
              <div
                role="alert"
                data-testid="admin-auth-error"
                className="p-3 text-xs font-medium text-rose-800 bg-rose-50 border border-rose-200 rounded-lg"
              >
                {authError}
              </div>
            )}

            <button
              type="button"
              disabled={authSubmitting}
              onClick={() => void handleGoogleAdminLogin()}
              data-testid="admin-google-login-btn"
              className="w-full py-2.5 px-4 text-xs sm:text-sm font-semibold text-slate-800 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg shadow-xs flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-teal-700" aria-hidden="true" />
              <span>{t.moderation.adminGoogleBtn}</span>
            </button>

            <div className="relative flex items-center justify-center">
              <span className="absolute inset-x-0 h-px bg-slate-200" aria-hidden="true" />
              <span className="relative bg-white px-3 text-[11px] font-medium text-slate-500">
                {t.auth.orDivider}
              </span>
            </div>

            {sessionStatus && !sessionStatus.configured ? (
              <form onSubmit={handleClaimAdmin} className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-claim-password"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    {t.moderation.adminPasswordLabel}
                  </label>
                  <div className="relative">
                    <input
                      id="admin-claim-password"
                      data-testid="admin-claim-password-input"
                      type={showPassword ? 'text' : 'password'}
                      dir="ltr"
                      required
                      minLength={6}
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      placeholder="••••••"
                      className="w-full pl-3 pr-10 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label="Toggle password"
                      className="absolute top-1/2 -translate-y-1/2 right-2.5 p-1 text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={authSubmitting}
                  data-testid="admin-claim-submit-btn"
                  className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-lg cursor-pointer"
                >
                  {t.moderation.adminClaimBtn}
                </button>
              </form>
            ) : (
              <form onSubmit={handleAdminLogin} className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-login-email"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    {t.moderation.adminEmailLabel}
                  </label>
                  <input
                    id="admin-login-email"
                    data-testid="admin-login-email-input"
                    type="email"
                    dir="ltr"
                    required
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="lhcenoukhwawou500@gmail.com"
                    className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-login-password"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    {t.moderation.adminPasswordLabel}
                  </label>
                  <div className="relative">
                    <input
                      id="admin-login-password"
                      data-testid="admin-login-password-input"
                      type={showPassword ? 'text' : 'password'}
                      dir="ltr"
                      required
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      placeholder="••••••"
                      className="w-full pl-3 pr-10 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label="Toggle password"
                      className="absolute top-1/2 -translate-y-1/2 right-2.5 p-1 text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={authSubmitting}
                  data-testid="admin-login-submit-btn"
                  className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-lg cursor-pointer"
                >
                  {t.moderation.adminLoginBtn}
                </button>
              </form>
            )}
          </div>
        ) : (
          /* Authenticated Moderation Queue */
          <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-1">
                <h1 className="text-2xl font-extrabold text-slate-900">
                  {t.moderation.adminTitle}
                </h1>
                <p className="text-sm text-slate-600">{t.moderation.adminSubtitle}</p>
              </div>
              {isGoogleAdmin && counts.pending + counts.approved + counts.rejected === 0 && (
                <button
                  type="button"
                  disabled={seedingStarters}
                  onClick={() => void handleSeedStarterListings()}
                  data-testid="admin-seed-starters-btn"
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-teal-900 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
                >
                  <PlusCircle className="w-4 h-4 text-teal-700" aria-hidden="true" />
                  <span>{t.moderation.adminStarterSeedBtn}</span>
                </button>
              )}
            </div>

            {actionError && (
              <div
                role="alert"
                className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs font-medium text-rose-900"
              >
                {actionError}
              </div>
            )}

            {actionSuccess && (
              <div
                role="status"
                data-testid="admin-action-success"
                className="p-3.5 bg-teal-50 border border-teal-200 rounded-xl flex items-center justify-between gap-2 text-xs font-medium text-teal-900"
              >
                <span>{actionSuccess}</span>
                <button
                  type="button"
                  onClick={() => setActionSuccess('')}
                  className="cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl w-fit">
              <button
                type="button"
                data-testid="admin-tab-pending"
                onClick={() => setActiveTab('pending')}
                className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  activeTab === 'pending'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.moderation.adminTabPending} ({counts.pending})
              </button>
              <button
                type="button"
                data-testid="admin-tab-approved"
                onClick={() => setActiveTab('approved')}
                className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  activeTab === 'approved'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.moderation.adminTabApproved} ({counts.approved})
              </button>
              <button
                type="button"
                data-testid="admin-tab-rejected"
                onClick={() => setActiveTab('rejected')}
                className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  activeTab === 'rejected'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.moderation.adminTabRejected} ({counts.rejected})
              </button>
              <button
                type="button"
                data-testid="admin-tab-blocked"
                onClick={() => setActiveTab('blocked')}
                className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  activeTab === 'blocked'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.moderation.adminTabBlocked} ({blockedUsers.length})
              </button>
            </div>

            {queueLoading ? (
              <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-600">
                {t.search.loadingMessage}
              </div>
            ) : activeTab === 'blocked' ? (
              blockedUsers.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-600">
                  {t.moderation.adminBlockedUsersEmpty}
                </div>
              ) : (
                <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
                  {blockedUsers.map((entry) => (
                    <div
                      key={entry.email}
                      data-testid={`admin-blocked-user-${entry.email}`}
                      className="p-5 flex flex-wrap items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <p className="text-sm font-bold text-slate-900 font-mono-num" dir="ltr">
                          {entry.email}
                        </p>
                        <p className="text-xs text-slate-600">{entry.reason}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleUnblockUser(entry)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg cursor-pointer"
                      >
                        <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.moderation.adminUnblockBtn}</span>
                      </button>
                    </div>
                  ))}
                </div>
              )
            ) : listings.length === 0 ? (
              <div
                data-testid="admin-empty-queue"
                className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-600"
              >
                {t.moderation.adminEmptyQueue}
              </div>
            ) : (
              <div className="space-y-6">
                {listings.map((item) => {
                  const { title, description, address } = getLocalizedListingText(item, lang);
                  const listingReports = reports.filter((r) => r.listingId === item.id);
                  const activePhotoIdx = activePhotoMap[item.id] ?? 0;
                  const activePhoto = item.photos[activePhotoIdx] || item.photos[0];
                  const isBusy = busyId === item.id;

                  return (
                    <article
                      key={item.id}
                      data-testid={`admin-listing-card-${item.id}`}
                      className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6 shadow-xs"
                    >
                      {/* Top Metadata & Uploader Info */}
                      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="inline-flex items-center gap-1 font-semibold text-teal-800">
                              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                              {getDistrictLabel(item.district, lang)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-slate-700">
                              {t.propertyTypes[item.propertyType]}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-num font-bold text-slate-900">
                              {formatPriceMAD(item.priceMAD, lang)}
                            </span>
                            {(item.reportsCount ?? 0) > 0 && (
                              <span
                                data-testid={`admin-reports-badge-${item.id}`}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-bold"
                              >
                                <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                                {item.reportsCount} {t.moderation.adminReportsBadge}
                              </span>
                            )}
                          </div>
                          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                            {title}
                          </h2>
                          <p className="text-xs text-slate-500">{address}</p>
                        </div>

                        {/* Uploader Info Card */}
                        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs space-y-1 min-w-[240px]">
                          <p className="font-bold text-slate-800">
                            {t.moderation.adminUploaderLabel}
                          </p>
                          <p className="text-slate-700 font-medium">
                            {item.ownerName || item.contact.contactName}
                          </p>
                          <p className="font-mono-num text-teal-800" dir="ltr">
                            {item.ownerEmail || item.contact.email || item.ownerId}
                          </p>
                          {item.contact.phone && (
                            <p className="font-mono-num text-slate-600" dir="ltr">
                              {item.contact.phone}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Full Description */}
                      <div className="space-y-2">
                        <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                          {description}
                        </p>
                        {item.rejectionReason && (
                          <p className="text-xs font-medium text-rose-800 bg-rose-50 border border-rose-200 rounded-lg p-2.5">
                            {t.moderation.rejectionReasonTitle} {item.rejectionReason}
                          </p>
                        )}
                        {listingReports.length > 0 && (
                          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg space-y-1 text-xs text-amber-950">
                            {listingReports.slice(0, 5).map((rep) => (
                              <p key={rep.id}>
                                • {rep.reason} ({rep.createdAt.slice(0, 10)})
                              </p>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Media Inspection: Photo Gallery Viewer & Inline Video Player */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Gallery Viewer */}
                        <div className="space-y-3">
                          <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                            <ImageIcon className="w-4 h-4 text-teal-700" aria-hidden="true" />
                            <span>
                              {t.moderation.adminGalleryLabel} ({item.photos.length})
                            </span>
                          </div>
                          {item.photos.length === 0 ? (
                            <div className="p-6 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-500 text-center">
                              {t.moderation.adminNoPhotos}
                            </div>
                          ) : (
                            <div className="space-y-2.5">
                              {activePhoto && (
                                <button
                                  type="button"
                                  onClick={() => setLightboxUrl(activePhoto)}
                                  className="block w-full aspect-[16/10] bg-slate-100 rounded-xl overflow-hidden border border-slate-200 cursor-zoom-in"
                                >
                                  <img
                                    src={activePhoto}
                                    alt={title}
                                    className="w-full h-full object-cover"
                                  />
                                </button>
                              )}
                              {item.photos.length > 1 && (
                                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                                  {item.photos.map((photo, idx) => (
                                    <button
                                      key={`${photo}-${idx}`}
                                      type="button"
                                      onClick={() =>
                                        setActivePhotoMap((prev) => ({ ...prev, [item.id]: idx }))
                                      }
                                      className={`w-16 aspect-[4/3] rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer ${
                                        idx === activePhotoIdx
                                          ? 'border-teal-700'
                                          : 'border-transparent opacity-70'
                                      }`}
                                    >
                                      <img
                                        src={photo}
                                        alt={`${title} ${idx + 1}`}
                                        className="w-full h-full object-cover"
                                      />
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Inline Video Player */}
                        <div className="space-y-3">
                          <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                            <Film className="w-4 h-4 text-teal-700" aria-hidden="true" />
                            <span>
                              {t.moderation.adminVideosLabel} ({item.videos.length})
                            </span>
                          </div>
                          {item.videos.length === 0 ? (
                            <div className="p-6 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-500 text-center">
                              {t.moderation.adminNoVideos}
                            </div>
                          ) : (
                            <div className="space-y-3">
                              {item.videos.map((vid) => (
                                <VideoWalkthroughPlayer
                                  key={vid.id}
                                  video={vid}
                                  photos={item.photos}
                                  lang={lang}
                                  t={t}
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Three Moderation Actions: Approve, Reject, Delete & Ban */}
                      <div className="pt-4 border-t border-slate-100 space-y-4">
                        <div className="flex flex-wrap items-center gap-3">
                          <button
                            type="button"
                            disabled={isBusy}
                            data-testid={`admin-approve-btn-${item.id}`}
                            onClick={() => void handleApprove(item.id)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                            <span>{t.moderation.adminApproveBtn}</span>
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            data-testid={`admin-reject-toggle-${item.id}`}
                            onClick={() => {
                              setDeleteOpenId(null);
                              setRejectOpenId((prev) => (prev === item.id ? null : item.id));
                            }}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-amber-900 bg-amber-100 hover:bg-amber-200 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <Ban className="w-4 h-4" aria-hidden="true" />
                            <span>{t.moderation.adminRejectBtn}</span>
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            data-testid={`admin-delete-ban-toggle-${item.id}`}
                            onClick={() => {
                              setRejectOpenId(null);
                              setBanUserMap((prev) => ({
                                ...prev,
                                [item.id]: prev[item.id] ?? true,
                              }));
                              setDeleteOpenId((prev) => (prev === item.id ? null : item.id));
                            }}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-rose-700 hover:bg-rose-800 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                            <span>{t.moderation.adminDeleteBanBtn}</span>
                          </button>
                        </div>

                        {rejectOpenId === item.id && (
                          <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-3">
                            <input
                              type="text"
                              data-testid={`admin-reject-reason-${item.id}`}
                              value={rejectReasonMap[item.id] || ''}
                              onChange={(e) =>
                                setRejectReasonMap((prev) => ({
                                  ...prev,
                                  [item.id]: e.target.value,
                                }))
                              }
                              placeholder={t.moderation.adminRejectReasonPlaceholder}
                              className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-amber-300 rounded-lg focus:outline-none focus:border-amber-700"
                            />
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setRejectOpenId(null)}
                                className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg cursor-pointer"
                              >
                                {t.landlordDash.cancelEdit}
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                data-testid={`admin-reject-confirm-${item.id}`}
                                onClick={() => void handleReject(item.id)}
                                className="px-4 py-1.5 text-xs font-semibold text-white bg-amber-700 hover:bg-amber-800 rounded-lg cursor-pointer"
                              >
                                {t.moderation.adminRejectConfirmBtn}
                              </button>
                            </div>
                          </div>
                        )}

                        {deleteOpenId === item.id && (
                          <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl space-y-3">
                            <label className="flex items-center gap-2 text-xs font-semibold text-rose-950 cursor-pointer">
                              <input
                                type="checkbox"
                                data-testid={`admin-ban-user-checkbox-${item.id}`}
                                checked={banUserMap[item.id] ?? true}
                                onChange={(e) =>
                                  setBanUserMap((prev) => ({
                                    ...prev,
                                    [item.id]: e.target.checked,
                                  }))
                                }
                                className="w-4 h-4 rounded border-rose-400 text-rose-700"
                              />
                              <UserX className="w-4 h-4 text-rose-700" aria-hidden="true" />
                              <span>{t.moderation.adminBlockUserCheckbox}</span>
                            </label>
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setDeleteOpenId(null)}
                                className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg cursor-pointer"
                              >
                                {t.landlordDash.cancelEdit}
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                data-testid={`admin-delete-ban-confirm-${item.id}`}
                                onClick={() => void handleDeleteAndBan(item.id)}
                                className="px-4 py-1.5 text-xs font-semibold text-white bg-rose-700 hover:bg-rose-800 rounded-lg cursor-pointer"
                              >
                                {t.moderation.adminDeleteBanConfirmBtn}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Gallery Lightbox */}
      {lightboxUrl && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxUrl(null)}
          className="fixed inset-0 z-[10000] bg-slate-950/90 flex items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            aria-label="Close"
            className="absolute top-4 end-4 p-2 rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxUrl}
            alt=""
            className="max-w-full max-h-[88vh] rounded-xl object-contain"
          />
        </div>
      )}
    </div>
  );
}
