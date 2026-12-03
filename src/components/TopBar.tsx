import { useState } from 'react';
import { Globe, Menu, ShieldCheck, X } from 'lucide-react';
import { Language, PageView, User, UserRole } from '../types/housing';
import { Translations } from '../i18n/translations';
import { getVisibleSpaces } from '../utils/listings';
import { PWAInstallButton } from './PWAInstallButton';

const ADMIN_OWNER_EMAIL = 'lhcenoukhwawou500@gmail.com';

interface TopBarProps {
  lang: Language;
  t: Translations;
  currentPage: PageView;
  user: User | null;
  preferredRole?: UserRole | null;
  onNavigate: (page: PageView) => void;
  onToggleLanguage: () => void;
  onLogout: () => void;
  onOpenDirector: () => void;
  onOpenAdmin?: () => void;
}

export function TopBar({
  lang,
  t,
  currentPage,
  user,
  preferredRole,
  onNavigate,
  onToggleLanguage,
  onLogout,
  onOpenDirector,
  onOpenAdmin,
}: TopBarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { showStudentSpace, showLandlordSpace } = getVisibleSpaces(
    user,
    currentPage,
    preferredRole
  );
  const isOwnerAdmin = user?.email.trim().toLowerCase() === ADMIN_OWNER_EMAIL;

  const navLinkClass = (active: boolean) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-colors py-1 border-b-2 ${
      active
        ? 'text-teal-800 border-teal-700'
        : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
    }`;

  const handleNav = (page: PageView) => {
    setMobileMenuOpen(false);
    onNavigate(page);
  };

  return (
    <header className="sticky top-0 z-[9990] bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3 lg:gap-4">
        {/* Zone 1: Single-line Brand Wordmark */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0 min-w-0">
          <button
            type="button"
            onClick={() => handleNav('home')}
            dir="ltr"
            className="bg-transparent p-0 border-0 inline-flex items-baseline gap-2 whitespace-nowrap shrink-0 select-none focus-visible:outline-2 focus-visible:outline-teal-700 cursor-pointer"
          >
            <span className="brand-wordmark-flow font-['Plus_Jakarta_Sans',sans-serif] text-[22px] sm:text-[24px] font-black tracking-[0.06em]">
              IFRI
            </span>
            <span className="text-slate-300 font-light text-lg" aria-hidden="true">
              |
            </span>
            <span className="brand-wordmark-flow font-[Georgia] italic font-semibold text-[18px] sm:text-[19px] tracking-tight">
              imteɣren
            </span>
          </button>
        </div>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav
          aria-label={lang === 'ar' ? 'التنقل الرئيسي' : 'Navigation principale'}
          className="hidden md:flex items-center gap-3.5 lg:gap-4 xl:gap-6"
        >
          <button
            type="button"
            onClick={() => handleNav('home')}
            className={navLinkClass(currentPage === 'home')}
          >
            {t.nav.home}
          </button>
          <button
            type="button"
            onClick={() => handleNav('search')}
            className={navLinkClass(currentPage === 'search' || currentPage === 'detail')}
          >
            {t.nav.browse}
          </button>
          {showStudentSpace && (
            <button
              type="button"
              onClick={() => handleNav('student-dashboard')}
              className={navLinkClass(currentPage === 'student-dashboard')}
            >
              {t.nav.studentDashboard}
            </button>
          )}
          {showLandlordSpace && (
            <button
              type="button"
              onClick={() => handleNav('landlord-dashboard')}
              className={navLinkClass(currentPage === 'landlord-dashboard')}
            >
              {t.nav.landlordDashboard}
            </button>
          )}
          {isOwnerAdmin && onOpenAdmin && (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAdmin();
              }}
              data-testid="topbar-admin-btn"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 px-2.5 py-1 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.moderation.adminNavLabel}</span>
            </button>
          )}
        </nav>

        {/* Zone 3: Language Switcher + PWA Install + Primary Action */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div className="hidden sm:flex items-center">
            <PWAInstallButton lang={lang} t={t} compact />
          </div>
          <button
            type="button"
            onClick={onToggleLanguage}
            aria-label={lang === 'ar' ? 'التبديل إلى الفرنسية' : 'Passer en arabe'}
            data-testid="lang-toggle-btn"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
            <span>{t.langToggleLabel}</span>
          </button>

          {user ? (
            <div className="hidden md:flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  handleNav(user.role === 'landlord' ? 'landlord-dashboard' : 'student-dashboard')
                }
                className="px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer max-w-[160px] truncate"
              >
                {user.name.split('/')[0].trim()}
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.nav.signOut}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => handleNav('login')}
              className="hidden md:inline-flex px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.nav.signIn}
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={lang === 'ar' ? 'فتح القائمة' : 'Ouvrir le menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="block w-full text-start px-3 py-2.5 rounded-lg text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            {t.nav.home}
          </button>
          <button
            type="button"
            onClick={() => handleNav('search')}
            className="block w-full text-start px-3 py-2.5 rounded-lg text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            {t.nav.browse}
          </button>
          {showStudentSpace && (
            <button
              type="button"
              onClick={() => handleNav('student-dashboard')}
              className="block w-full text-start px-3 py-2.5 rounded-lg text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              {t.nav.studentDashboard}
            </button>
          )}
          {showLandlordSpace && (
            <button
              type="button"
              onClick={() => handleNav('landlord-dashboard')}
              className="block w-full text-start px-3 py-2.5 rounded-lg text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              {t.nav.landlordDashboard}
            </button>
          )}
          {isOwnerAdmin && onOpenAdmin && (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAdmin();
              }}
              className="flex items-center gap-2 w-full text-start px-3 py-2.5 rounded-lg text-sm font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100"
            >
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>{t.moderation.adminNavLabel}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenDirector();
            }}
            data-testid="director-trigger-mobile"
            className="flex items-center gap-2.5 w-full text-start px-3 py-2.5 rounded-lg text-sm font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            <span className="w-6 h-6 rounded-full bg-teal-700 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
              LO
            </span>
            <span className="text-xs font-semibold text-slate-600">{t.director.roleBadge}</span>
            <span className="text-xs font-bold text-slate-900" dir="ltr">
              {t.director.displayName}
            </span>
          </button>
          <div className="pt-1 flex items-center justify-start">
            <PWAInstallButton lang={lang} t={t} />
          </div>
          <div className="pt-2 border-t border-slate-100">
            {user ? (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onLogout();
                }}
                className="block w-full text-start px-3 py-2.5 rounded-lg text-sm font-semibold text-rose-700 hover:bg-rose-50"
              >
                {t.nav.signOut}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleNav('login')}
                className="block w-full text-center px-4 py-2.5 rounded-lg text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800"
              >
                {t.nav.signIn}
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
