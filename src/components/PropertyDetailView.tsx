import { FormEvent, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Building2,
  Check,
  ExternalLink,
  Flag,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  X,
} from 'lucide-react';
import { Language, Listing, User } from '../types/housing';
import { Translations } from '../i18n/translations';
import { formatPriceMAD, getDistrictLabel, getLocalizedListingText, isValidEmail } from '../utils/listings';
import { ErrachidiaMap } from './ErrachidiaMap';
import { VideoWalkthroughPlayer } from './VideoWalkthroughPlayer';

interface PropertyDetailViewProps {
  listing: Listing;
  lang: Language;
  t: Translations;
  isSaved: boolean;
  currentUser: User | null;
  onBack: () => void;
  onToggleSave: (id: string) => void;
  onSendInquiry: (payload: {
    listingId: string;
    studentName: string;
    studentPhone: string;
    studentEmail: string;
    moveInDate: string;
    message: string;
  }) => void;
  onReportListing: (
    listingId: string,
    reason: string
  ) => Promise<{ ok: boolean; revertedToPending?: boolean; error?: string }>;
}

export function PropertyDetailView({
  listing,
  lang,
  t,
  isSaved,
  currentUser,
  onBack,
  onToggleSave,
  onSendInquiry,
  onReportListing,
}: PropertyDetailViewProps) {
  const [mediaTab, setMediaTab] = useState<'photos' | 'videos'>('photos');
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);

  const [studentName, setStudentName] = useState(
    currentUser?.name.split('/')[0].trim() || ''
  );
  const [studentPhone, setStudentPhone] = useState(currentUser?.phone || '');
  const [studentEmail, setStudentEmail] = useState(currentUser?.email || '');
  const [moveInDate, setMoveInDate] = useState('2026-12-01');
  const [message, setMessage] = useState('');
  const [inquiryError, setInquiryError] = useState('');
  const [inquirySuccess, setInquirySuccess] = useState(false);

  // Report Modal states
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [isReporting, setIsReporting] = useState(false);
  const [reportFeedback, setReportFeedback] = useState<{
    type: 'success' | 'reverted' | 'error';
    text: string;
  } | null>(null);

  const BackIcon = lang === 'ar' ? ArrowRight : ArrowLeft;
  const { title, description, address } = getLocalizedListingText(listing, lang);
  const districtLabel = getDistrictLabel(listing.district, lang);
  const typeLabel = t.propertyTypes[listing.propertyType];
  const roomsText =
    listing.rooms === 1
      ? t.card.roomSingle
      : `${listing.rooms} ${t.card.rooms}`;

  const activePhoto = listing.photos[activePhotoIndex] || listing.photos[0];
  const hasAnySharedContact =
    (listing.contact.sharePhone && listing.contact.phone) ||
    (listing.contact.shareWhatsapp && listing.contact.whatsapp) ||
    (listing.contact.shareEmail && listing.contact.email);

  const handleInquirySubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!studentName.trim() || !studentPhone.trim() || !isValidEmail(studentEmail) || !message.trim()) {
      setInquiryError(t.detail.inquiryValidationError);
      setInquirySuccess(false);
      return;
    }
    setInquiryError('');
    onSendInquiry({
      listingId: listing.id,
      studentName: studentName.trim(),
      studentPhone: studentPhone.trim(),
      studentEmail: studentEmail.trim(),
      moveInDate,
      message: message.trim(),
    });
    setInquirySuccess(true);
    setMessage('');
  };

  const handleReportSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isReporting) return;
    setIsReporting(true);
    try {
      const result = await onReportListing(listing.id, reportReason.trim());
      if (!result.ok) {
        setReportFeedback({
          type: 'error',
          text: result.error || t.auth.sendErrorGeneric,
        });
        return;
      }
      setReportModalOpen(false);
      setReportReason('');
      setReportFeedback({
        type: result.revertedToPending ? 'reverted' : 'success',
        text: result.revertedToPending
          ? t.moderation.reportRevertedNotice
          : t.moderation.reportSuccess,
      });
    } finally {
      setIsReporting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-teal-800 transition-colors cursor-pointer"
        >
          <BackIcon className="w-4 h-4" aria-hidden="true" />
          <span>{t.detail.backToResults}</span>
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          {listing.status === 'approved' && (
            <button
              type="button"
              data-testid="report-listing-btn"
              onClick={() => {
                setReportFeedback(null);
                setReportModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100 transition-colors cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.moderation.reportBtn}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onToggleSave(listing.id)}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
              isSaved
                ? 'bg-teal-700 text-white border-teal-700'
                : 'bg-white text-slate-800 border-slate-300 hover:border-teal-700'
            }`}
          >
            <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
            <span>{isSaved ? t.detail.savedProperty : t.detail.saveProperty}</span>
          </button>
        </div>
      </div>

      {reportFeedback && (
        <div
          role={reportFeedback.type === 'error' ? 'alert' : 'status'}
          data-testid="report-feedback-banner"
          className={`p-4 rounded-xl border text-xs sm:text-sm font-medium flex items-center justify-between gap-3 ${
            reportFeedback.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-900'
              : reportFeedback.type === 'reverted'
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : 'bg-teal-50 border-teal-200 text-teal-900'
          }`}
        >
          <span>{reportFeedback.text}</span>
          <button
            type="button"
            onClick={() => setReportFeedback(null)}
            aria-label="Close"
            className="cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Title & Unboxed Metadata */}
      <div className="space-y-3 border-b border-slate-200 pb-6">
        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
          <span className="inline-flex items-center gap-1 font-semibold text-teal-800">
            <MapPin className="w-4 h-4" aria-hidden="true" />
            {t.cityFixed} — {districtLabel}
          </span>
          <span aria-hidden="true">·</span>
          <span>{typeLabel}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{roomsText}</span>
          <span aria-hidden="true">·</span>
          <span className={listing.available ? 'text-teal-700 font-semibold' : 'text-amber-700 font-semibold'}>
            {listing.available ? t.card.available : t.card.unavailable}
          </span>
        </div>

        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 max-w-3xl text-balance">
            {title}
          </h1>
          <div className="text-end">
            <span className="text-3xl font-extrabold text-slate-900 font-mono-num">
              {formatPriceMAD(listing.priceMAD, lang)}
            </span>
            <span className="text-sm text-slate-500 ms-1.5">{t.card.perMonth}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left / Main Column: Media, Description, Amenities, Map */}
        <div className="lg:col-span-8 space-y-8">
          {/* Media Switcher (Photos / Videos) */}
          <div className="space-y-4">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
              <button
                type="button"
                onClick={() => setMediaTab('photos')}
                className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  mediaTab === 'photos'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.detail.photosTab} ({listing.photos.length})
              </button>
              <button
                type="button"
                onClick={() => setMediaTab('videos')}
                className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  mediaTab === 'videos'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.detail.videosTab} ({listing.videos.length})
              </button>
            </div>

            {mediaTab === 'photos' ? (
              listing.photos.length === 0 ? (
                <div className="p-10 bg-white border border-slate-200 rounded-xl text-center space-y-3">
                  <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center mx-auto">
                    <Building2 className="w-6 h-6 text-teal-700" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-bold text-slate-900">{t.card.noPhotosTitle}</p>
                  <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                    {t.detail.noRealPhotos}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="aspect-[16/10] bg-slate-100 rounded-xl overflow-hidden border border-slate-200">
                    {activePhoto && (
                      <img
                        src={activePhoto}
                        alt={title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                  {listing.photos.length > 1 && (
                    <div className="flex items-center gap-3 overflow-x-auto pb-1">
                      {listing.photos.map((photo, idx) => (
                        <button
                          key={`${photo}-${idx}`}
                          type="button"
                          onClick={() => setActivePhotoIndex(idx)}
                          className={`w-24 aspect-[4/3] rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer transition-opacity ${
                            idx === activePhotoIndex
                              ? 'border-teal-700 opacity-100'
                              : 'border-transparent opacity-70 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={photo}
                            alt={`${title} ${idx + 1}`}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )
            ) : listing.videos.length > 0 ? (
              <div className="space-y-4">
                {listing.videos.map((vid) => (
                  <VideoWalkthroughPlayer
                    key={vid.id}
                    video={vid}
                    photos={listing.photos}
                    lang={lang}
                    t={t}
                  />
                ))}
              </div>
            ) : (
              <div className="p-8 bg-white border border-slate-200 rounded-xl text-center text-sm text-slate-600">
                {t.detail.noVideos}
              </div>
            )}
          </div>

          {/* Description */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <h2 className="text-lg font-bold text-slate-900">{t.detail.descriptionTitle}</h2>
            <p className="text-base text-slate-700 leading-relaxed whitespace-pre-line">
              {description}
            </p>
          </section>

          {/* Key Specifications Table */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">{t.detail.specsTitle}</h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="py-2 border-b border-slate-100 flex justify-between gap-4">
                <dt className="text-slate-500">{t.detail.cityLabel}</dt>
                <dd className="font-semibold text-slate-900">{t.cityFixed}</dd>
              </div>
              <div className="py-2 border-b border-slate-100 flex justify-between gap-4">
                <dt className="text-slate-500">{t.detail.districtLabel}</dt>
                <dd className="font-semibold text-slate-900">{districtLabel}</dd>
              </div>
              <div className="py-2 border-b border-slate-100 flex justify-between gap-4">
                <dt className="text-slate-500">{t.detail.typeLabel}</dt>
                <dd className="font-semibold text-slate-900">{typeLabel}</dd>
              </div>
              <div className="py-2 border-b border-slate-100 flex justify-between gap-4">
                <dt className="text-slate-500">{t.detail.roomsLabel}</dt>
                <dd className="font-semibold text-slate-900 font-mono-num">{roomsText}</dd>
              </div>
              <div className="py-2 border-b border-slate-100 flex justify-between gap-4 sm:col-span-2">
                <dt className="text-slate-500 shrink-0">{t.detail.addressLabel}</dt>
                <dd className="font-semibold text-slate-900 text-end">{address}</dd>
              </div>
            </dl>
          </section>

          {/* Amenities */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">{t.detail.amenitiesTitle}</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {listing.amenities.map((am) => (
                <div
                  key={am}
                  className="flex items-center gap-2 text-sm font-medium text-slate-800 py-1.5"
                >
                  <Check className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
                  <span>{t.amenities[am]}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Errachidia Map Section */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">{t.detail.mapTitle}</h2>
                <p className="text-xs text-slate-600 mt-0.5">{t.detail.mapSubtitle}</p>
              </div>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${listing.coordinates.lat},${listing.coordinates.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800 hover:text-teal-900"
              >
                <span>{t.detail.openExternalMap}</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
            <ErrachidiaMap
              lang={lang}
              t={t}
              mode="view-single"
              pinCoordinates={listing.coordinates}
              heightClass="h-72 sm:h-80"
            />
          </section>
        </div>

        {/* Right Column: Contact Details & Visit Request Form */}
        <aside className="lg:col-span-4 space-y-6">
          {/* Landlord Shared Contact Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-slate-900">{t.detail.contactTitle}</h2>
              <p className="text-xs text-slate-500">{t.detail.contactNote}</p>
            </div>

            <div className="pt-2 border-t border-slate-100 space-y-3 text-sm">
              <p className="font-bold text-slate-900">{listing.contact.contactName}</p>

              {hasAnySharedContact ? (
                <div className="space-y-2.5">
                  {listing.contact.sharePhone && listing.contact.phone && (
                    <a
                      href={`tel:${listing.contact.phone}`}
                      className="flex items-center justify-between p-3 rounded-lg bg-slate-50 hover:bg-teal-50 border border-slate-200 transition-colors"
                    >
                      <span className="inline-flex items-center gap-2 font-medium text-slate-700">
                        <Phone className="w-4 h-4 text-teal-700" aria-hidden="true" />
                        {t.detail.phoneLabel}
                      </span>
                      <span className="font-mono-num font-semibold text-slate-900" dir="ltr">
                        {listing.contact.phone}
                      </span>
                    </a>
                  )}

                  {listing.contact.shareWhatsapp && listing.contact.whatsapp && (
                    <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200">
                      <span className="inline-flex items-center gap-2 font-medium text-slate-700">
                        <MessageCircle className="w-4 h-4 text-teal-700" aria-hidden="true" />
                        {t.detail.whatsappLabel}
                      </span>
                      <span className="font-mono-num font-semibold text-slate-900" dir="ltr">
                        {listing.contact.whatsapp}
                      </span>
                    </div>
                  )}

                  {listing.contact.shareEmail && listing.contact.email && (
                    <a
                      href={`mailto:${listing.contact.email}`}
                      className="flex items-center justify-between p-3 rounded-lg bg-slate-50 hover:bg-teal-50 border border-slate-200 transition-colors gap-2"
                    >
                      <span className="inline-flex items-center gap-2 font-medium text-slate-700 shrink-0">
                        <Mail className="w-4 h-4 text-teal-700" aria-hidden="true" />
                        {t.detail.emailLabel}
                      </span>
                      <span className="text-xs font-medium text-slate-900 truncate" dir="ltr">
                        {listing.contact.email}
                      </span>
                    </a>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-200">
                  {t.detail.noSharedContact}
                </p>
              )}

              {(listing.contact.preferredHoursAr || listing.contact.preferredHoursFr) && (
                <p className="text-xs text-slate-500">
                  {t.detail.hoursLabel}:{' '}
                  <span className="font-medium text-slate-700">
                    {lang === 'ar'
                      ? listing.contact.preferredHoursAr || listing.contact.preferredHoursFr
                      : listing.contact.preferredHoursFr || listing.contact.preferredHoursAr}
                  </span>
                </p>
              )}
            </div>
          </div>

          {/* Inquiry Form */}
          <form
            onSubmit={handleInquirySubmit}
            className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
          >
            <h2 className="text-base font-bold text-slate-900">{t.detail.inquiryTitle}</h2>

            {inquiryError && (
              <div
                role="alert"
                className="p-3 text-xs font-medium text-rose-800 bg-rose-50 border border-rose-200 rounded-lg"
              >
                {inquiryError}
              </div>
            )}

            {inquirySuccess && (
              <div
                role="status"
                className="p-3 text-xs font-medium text-teal-900 bg-teal-50 border border-teal-200 rounded-lg"
              >
                {t.detail.inquirySent}
              </div>
            )}

            <div className="space-y-1">
              <label htmlFor="inq-name" className="block text-xs font-semibold text-slate-700">
                {t.detail.inquiryName}
              </label>
              <input
                id="inq-name"
                type="text"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="inq-phone" className="block text-xs font-semibold text-slate-700">
                {t.detail.inquiryPhone}
              </label>
              <input
                id="inq-phone"
                type="tel"
                dir="ltr"
                value={studentPhone}
                onChange={(e) => setStudentPhone(e.target.value)}
                placeholder="0661-000-000"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700 font-mono-num"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="inq-email" className="block text-xs font-semibold text-slate-700">
                {t.detail.inquiryEmail}
              </label>
              <input
                id="inq-email"
                type="email"
                dir="ltr"
                value={studentEmail}
                onChange={(e) => setStudentEmail(e.target.value)}
                placeholder="email@exemple.ma"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="inq-date" className="block text-xs font-semibold text-slate-700">
                {t.detail.inquiryMoveIn}
              </label>
              <input
                id="inq-date"
                type="date"
                value={moveInDate}
                onChange={(e) => setMoveInDate(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700 font-mono-num"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="inq-message" className="block text-xs font-semibold text-slate-700">
                {t.detail.inquiryMessage}
              </label>
              <textarea
                id="inq-message"
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={t.detail.inquiryPlaceholder}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer"
            >
              {t.detail.sendInquiry}
            </button>
          </form>
        </aside>
      </div>

      {/* Report Listing Modal */}
      {reportModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-modal-title"
          data-testid="report-listing-modal"
          className="fixed inset-0 z-[10000] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleReportSubmit}
            className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <h2 id="report-modal-title" className="text-lg font-bold text-slate-900">
                  {t.moderation.reportModalTitle}
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {t.moderation.reportModalSubtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReportModalOpen(false)}
                aria-label={t.moderation.reportCancelBtn}
                className="p-1 text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <textarea
              data-testid="report-reason-input"
              rows={3}
              required
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder={t.moderation.reportReasonPlaceholder}
              className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-rose-600"
            />

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setReportModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                {t.moderation.reportCancelBtn}
              </button>
              <button
                type="submit"
                disabled={isReporting}
                data-testid="report-submit-btn"
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-700 hover:bg-rose-800 disabled:opacity-60 rounded-lg cursor-pointer"
              >
                {t.moderation.reportSubmitBtn}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
