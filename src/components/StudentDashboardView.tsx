import { useState } from 'react';
import { Bookmark, Mail, MessageSquare, Trash2 } from 'lucide-react';
import { Inquiry, Language, Listing, User } from '../types/housing';
import { Translations } from '../i18n/translations';
import { formatPriceMAD, getDistrictLabel, getLocalizedListingText } from '../utils/listings';
import { PropertyCard } from './PropertyCard';

interface StudentDashboardViewProps {
  lang: Language;
  t: Translations;
  user: User | null;
  listings: Listing[];
  favorites: string[];
  inquiries: Inquiry[];
  onSelectListing: (id: string) => void;
  onToggleSave: (id: string) => void;
  onExploreSearch: () => void;
  onGoAuth: (mode: 'login' | 'register' | 'forgot-password') => void;
}

export function StudentDashboardView({
  lang,
  t,
  user,
  listings,
  favorites,
  inquiries,
  onSelectListing,
  onToggleSave,
  onExploreSearch,
  onGoAuth,
}: StudentDashboardViewProps) {
  const [activeTab, setActiveTab] = useState<'saved' | 'inquiries'>('saved');

  if (!user || !user.email) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center mx-auto">
            <Mail className="w-5 h-5 text-teal-700" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-extrabold text-slate-900">{t.auth.accountGateTitle}</h1>
          <p className="text-sm text-slate-600 leading-relaxed">{t.auth.accountGateDesc}</p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onGoAuth('register')}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer"
            >
              {t.auth.accountGateCta}
            </button>
            <button
              type="button"
              onClick={() => onGoAuth('login')}
              className="px-5 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              {t.nav.signIn}
            </button>
          </div>
          <div>
            <button
              type="button"
              onClick={() => onGoAuth('forgot-password')}
              data-testid="student-forgot-password-btn"
              className="text-xs font-semibold text-teal-800 hover:underline cursor-pointer"
            >
              {t.auth.forgotPasswordLink}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const savedListings = listings.filter((l) => favorites.includes(l.id));
  const myInquiries = user
    ? inquiries.filter((inq) => inq.studentId === user.id || inq.studentEmail === user.email)
    : inquiries;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header & Summary */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold text-slate-900">{t.studentDash.title}</h1>
          <p className="text-sm text-slate-600">{t.studentDash.subtitle}</p>
          <p className="text-xs font-medium text-teal-800 font-mono-num" dir="ltr">
            {user.email} · {t.auth.emailLinkedBadge}
          </p>
        </div>

        <div className="flex items-center gap-6 text-sm">
          <div>
            <span className="text-2xl font-extrabold text-slate-900 font-mono-num">
              {savedListings.length}
            </span>
            <span className="text-xs text-slate-500 ms-1.5">{t.studentDash.savedCount}</span>
          </div>
          <div className="h-8 w-px bg-slate-200" aria-hidden="true" />
          <div>
            <span className="text-2xl font-extrabold text-slate-900 font-mono-num">
              {myInquiries.length}
            </span>
            <span className="text-xs text-slate-500 ms-1.5">{t.studentDash.inquiriesCount}</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('saved')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
            activeTab === 'saved'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t.studentDash.savedTab}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('inquiries')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
            activeTab === 'inquiries'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t.studentDash.inquiriesTab}</span>
        </button>
      </div>

      {/* Saved Listings Tab */}
      {activeTab === 'saved' ? (
        savedListings.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
            <h2 className="text-lg font-bold text-slate-900">{t.studentDash.noSavedTitle}</h2>
            <p className="text-sm text-slate-600 max-w-md mx-auto">{t.studentDash.noSavedDesc}</p>
            <button
              type="button"
              onClick={onExploreSearch}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer"
            >
              {t.studentDash.exploreBtn}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {savedListings.map((listing) => (
              <div key={listing.id} className="space-y-2">
                <PropertyCard
                  listing={listing}
                  lang={lang}
                  t={t}
                  isSaved={true}
                  onSelect={onSelectListing}
                  onToggleSave={onToggleSave}
                />
                <button
                  type="button"
                  onClick={() => onToggleSave(listing.id)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-rose-700 px-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.studentDash.removeSaved}</span>
                </button>
              </div>
            ))}
          </div>
        )
      ) : myInquiries.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <h2 className="text-lg font-bold text-slate-900">{t.studentDash.noInquiriesTitle}</h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">{t.studentDash.noInquiriesDesc}</p>
          <button
            type="button"
            onClick={onExploreSearch}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer"
          >
            {t.studentDash.exploreBtn}
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
          {myInquiries.map((inq) => {
            const listing = listings.find((l) => l.id === inq.listingId);
            const title = listing
              ? getLocalizedListingText(listing, lang).title
              : inq.listingId;
            return (
              <div
                key={inq.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    {listing && (
                      <>
                        <span className="font-semibold text-teal-800">
                          {getDistrictLabel(listing.district, lang)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num">
                          {formatPriceMAD(listing.priceMAD, lang)}
                        </span>
                        <span aria-hidden="true">·</span>
                      </>
                    )}
                    <span className="font-mono-num">
                      {t.studentDash.moveInLabel}: {inq.moveInDate}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => listing && onSelectListing(listing.id)}
                    className="text-base font-bold text-slate-900 hover:text-teal-800 text-start cursor-pointer"
                  >
                    {title}
                  </button>
                  <p className="text-sm text-slate-600">{inq.message}</p>
                </div>

                <div className="shrink-0">
                  <span
                    className={`text-xs font-semibold ${
                      inq.status === 'replied' ? 'text-teal-700' : 'text-amber-700'
                    }`}
                  >
                    {inq.status === 'replied'
                      ? t.studentDash.statusReplied
                      : t.studentDash.statusPending}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
