import { ChangeEvent, FormEvent, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  Building2,
  CheckCircle2,
  Clock,
  Edit3,
  Film,
  ImagePlus,
  Mail,
  MapPin,
  Plus,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import {
  AMENITIES,
  ERRACHIDIA_DISTRICTS,
  PROPERTY_TYPES,
} from '../data/errachidia';
import {
  AmenityId,
  Coordinates,
  DistrictId,
  Inquiry,
  Language,
  Listing,
  MediaItem,
  PropertyType,
  User,
} from '../types/housing';
import { Translations } from '../i18n/translations';
import {
  uploadValidatedImageFiles,
  uploadValidatedVideoFiles,
} from '../services/integrationHooks';
import {
  formatPriceMAD,
  getDistrictLabel,
  getDistrictMeta,
  getLocalizedListingText,
  validateListingDraft,
} from '../utils/listings';
import { ErrachidiaMap } from './ErrachidiaMap';
import { TermsPrivacyModal } from './TermsPrivacyModal';

interface LandlordDashboardViewProps {
  lang: Language;
  t: Translations;
  user: User | null;
  listings: Listing[];
  isBlocked?: boolean;
  inquiries: Inquiry[];
  onCreateListing: (
    listing: Omit<Listing, 'status' | 'rejectionReason' | 'reportsCount' | 'createdAt' | 'moderatedAt'>
  ) => Promise<{ ok: true; listing: Listing } | { ok: false; error: string }>;
  onUpdateListing: (
    id: string,
    patch: Partial<Listing>
  ) => Promise<{ ok: true; listing: Listing } | { ok: false; error: string }>;
  onDeleteListing: (id: string) => Promise<void> | void;
  onSelectListing: (id: string) => void;
  onMarkInquiryReplied: (id: string) => void;
  onGoAuth: (mode: 'login' | 'register' | 'forgot-password') => void;
}

export function LandlordDashboardView({
  lang,
  t,
  user,
  listings,
  isBlocked = false,
  inquiries,
  onCreateListing,
  onUpdateListing,
  onDeleteListing,
  onSelectListing,
  onMarkInquiryReplied,
  onGoAuth,
}: LandlordDashboardViewProps) {
  const [activeTab, setActiveTab] = useState<'listings' | 'inquiries'>('listings');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedbackType, setFeedbackType] = useState<
    'added' | 'updated' | 'deleted' | null
  >(null);

  // Form states
  const [titleAr, setTitleAr] = useState('');
  const [titleFr, setTitleFr] = useState('');
  const [descriptionAr, setDescriptionAr] = useState('');
  const [descriptionFr, setDescriptionFr] = useState('');
  const [priceMAD, setPriceMAD] = useState('');
  const [rooms, setRooms] = useState('1');
  const [propertyType, setPropertyType] = useState<PropertyType>('studio');
  const [district, setDistrict] = useState<DistrictId>('pres_fste');
  const [addressAr, setAddressAr] = useState('');
  const [addressFr, setAddressFr] = useState('');
  const [amenities, setAmenities] = useState<AmenityId[]>(['wifi', 'water_heater']);
  const [coordinates, setCoordinates] = useState<Coordinates>({
    lat: 31.9388,
    lng: -4.4552,
  });
  const [photos, setPhotos] = useState<string[]>([]);
  const [videos, setVideos] = useState<MediaItem[]>([]);
  const [legalConfirmed, setLegalConfirmed] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [mediaErrors, setMediaErrors] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);

  const [contactName, setContactName] = useState(
    user?.name.split('/')[0].trim() || 'مالك سكن بالرشيدية'
  );
  const [phone, setPhone] = useState(user?.phone || '0662-000-000');
  const [whatsapp, setWhatsapp] = useState(user?.phone || '0662-000-000');
  const [email, setEmail] = useState(user?.email || '');
  const [preferredHours, setPreferredHours] = useState('09:00 - 20:00');
  const [sharePhone, setSharePhone] = useState(true);
  const [shareWhatsapp, setShareWhatsapp] = useState(true);
  const [shareEmail, setShareEmail] = useState(false);

  const [formErrors, setFormErrors] = useState<string[]>([]);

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
              data-testid="landlord-forgot-password-btn"
              className="text-xs font-semibold text-teal-800 hover:underline cursor-pointer"
            >
              {t.auth.forgotPasswordLink}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const myListings = listings.filter(
    (l) =>
      l.ownerId === user.id ||
      (l.ownerEmail && l.ownerEmail.toLowerCase() === user.email.toLowerCase())
  );
  const myListingIds = new Set(myListings.map((l) => l.id));
  const incomingInquiries = inquiries.filter((inq) => myListingIds.has(inq.listingId));

  const resetForm = () => {
    setEditingId(null);
    setTitleAr('');
    setTitleFr('');
    setDescriptionAr('');
    setDescriptionFr('');
    setPriceMAD('');
    setRooms('1');
    setPropertyType('studio');
    setDistrict('pres_fste');
    setAddressAr('');
    setAddressFr('');
    setAmenities(['wifi', 'water_heater']);
    setCoordinates({ lat: 31.9388, lng: -4.4552 });
    setPhotos([]);
    setVideos([]);
    setLegalConfirmed(false);
    setMediaErrors([]);
    setContactName(user?.name.split('/')[0].trim() || 'مالك سكن بالرشيدية');
    setPhone(user?.phone || '0662-000-000');
    setWhatsapp(user?.phone || '0662-000-000');
    setEmail(user?.email || '');
    setPreferredHours('09:00 - 20:00');
    setSharePhone(true);
    setShareWhatsapp(true);
    setShareEmail(false);
    setFormErrors([]);
  };

  const openAddForm = () => {
    if (isBlocked) return;
    resetForm();
    setFeedbackType(null);
    setShowForm(true);
  };

  const openEditForm = (listing: Listing) => {
    if (isBlocked) return;
    setEditingId(listing.id);
    setTitleAr(listing.titleAr);
    setTitleFr(listing.titleFr);
    setDescriptionAr(listing.descriptionAr);
    setDescriptionFr(listing.descriptionFr);
    setPriceMAD(String(listing.priceMAD));
    setRooms(String(listing.rooms));
    setPropertyType(listing.propertyType);
    setDistrict(listing.district);
    setAddressAr(listing.addressAr);
    setAddressFr(listing.addressFr);
    setAmenities(listing.amenities);
    setCoordinates(listing.coordinates);
    setPhotos(listing.photos);
    setVideos(listing.videos);
    setLegalConfirmed(false);
    setMediaErrors([]);
    setContactName(listing.contact.contactName);
    setPhone(listing.contact.phone);
    setWhatsapp(listing.contact.whatsapp);
    setEmail(listing.contact.email);
    setPreferredHours(listing.contact.preferredHoursAr || listing.contact.preferredHoursFr);
    setSharePhone(listing.contact.sharePhone);
    setShareWhatsapp(listing.contact.shareWhatsapp);
    setShareEmail(listing.contact.shareEmail);
    setFormErrors([]);
    setFeedbackType(null);
    setShowForm(true);
  };

  const handleDistrictChange = (nextDistrict: DistrictId) => {
    setDistrict(nextDistrict);
    const meta = getDistrictMeta(nextDistrict);
    setCoordinates({ lat: meta.lat, lng: meta.lng });
  };

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    setUploadingMedia(true);
    setMediaErrors([]);
    try {
      const { urls, errors } = await uploadValidatedImageFiles(e.target.files, user, lang);
      if (urls.length > 0) {
        setPhotos((prev) => [...prev, ...urls]);
      }
      if (errors.length > 0) {
        setMediaErrors(errors);
      }
    } finally {
      setUploadingMedia(false);
      e.target.value = '';
    }
  };

  const handleVideoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    setUploadingMedia(true);
    setMediaErrors([]);
    try {
      const { items, errors } = await uploadValidatedVideoFiles(e.target.files, user, lang);
      if (items.length > 0) {
        setVideos((prev) => [...prev, ...items]);
      }
      if (errors.length > 0) {
        setMediaErrors(errors);
      }
    } finally {
      setUploadingMedia(false);
      e.target.value = '';
    }
  };

  const toggleAmenity = (am: AmenityId) => {
    setAmenities((prev) =>
      prev.includes(am) ? prev.filter((item) => item !== am) : [...prev, am]
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting || uploadingMedia) return;

    const errors = validateListingDraft(
      {
        titleAr,
        titleFr,
        descriptionAr,
        descriptionFr,
        priceMAD,
        rooms,
        propertyType,
        district,
        addressAr,
        addressFr,
        amenities,
        contactName,
        phone,
        whatsapp,
        email,
        sharePhone,
        shareWhatsapp,
        shareEmail,
        coordinates,
        legalConfirmed,
      },
      lang
    );

    if (errors.length > 0) {
      setFormErrors(errors);
      return;
    }

    const existing = editingId ? listings.find((l) => l.id === editingId) : null;
    const payload: Omit<
      Listing,
      'status' | 'rejectionReason' | 'reportsCount' | 'createdAt' | 'moderatedAt'
    > = {
      id: editingId || `ifri-${Date.now()}`,
      ownerId: user.id,
      ownerName: user.name,
      ownerEmail: user.email,
      city: 'Errachidia',
      district,
      addressAr: addressAr.trim() || addressFr.trim(),
      addressFr: addressFr.trim() || addressAr.trim(),
      titleAr: titleAr.trim() || titleFr.trim(),
      titleFr: titleFr.trim() || titleAr.trim(),
      descriptionAr: descriptionAr.trim() || descriptionFr.trim(),
      descriptionFr: descriptionFr.trim() || descriptionAr.trim(),
      priceMAD: Number(priceMAD),
      rooms: Number(rooms),
      propertyType,
      amenities,
      photos,
      videos,
      coordinates,
      contact: {
        contactName: contactName.trim(),
        phone: phone.trim(),
        whatsapp: whatsapp.trim(),
        email: email.trim(),
        sharePhone,
        shareWhatsapp,
        shareEmail,
        preferredHoursAr: preferredHours.trim(),
        preferredHoursFr: preferredHours.trim(),
      },
      available: existing ? existing.available : true,
      legalConfirmed: true,
    };

    setIsSubmitting(true);
    setFormErrors([]);
    try {
      const result = editingId
        ? await onUpdateListing(editingId, payload)
        : await onCreateListing(payload);

      if (!result.ok) {
        setFormErrors([result.error]);
        return;
      }

      setFeedbackType(editingId ? 'updated' : 'added');
      setShowForm(false);
      setActiveTab('listings');
      resetForm();
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStatusBadge = (listing: Listing) => {
    if (listing.status === 'approved') {
      return (
        <span
          data-testid={`listing-status-badge-${listing.id}`}
          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200"
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
          <span>{t.moderation.statusApproved}</span>
        </span>
      );
    }
    if (listing.status === 'rejected') {
      return (
        <span
          data-testid={`listing-status-badge-${listing.id}`}
          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-200"
        >
          <Ban className="w-3.5 h-3.5 text-rose-700" aria-hidden="true" />
          <span>{t.moderation.statusRejected}</span>
        </span>
      );
    }
    return (
      <span
        data-testid={`listing-status-badge-${listing.id}`}
        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-900 border border-amber-200"
      >
        <Clock className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
        <span>{t.moderation.statusPending}</span>
      </span>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold text-slate-900">{t.landlordDash.title}</h1>
          <p className="text-sm text-slate-600">{t.landlordDash.subtitle}</p>
          <p className="text-xs font-medium text-teal-800 font-mono-num" dir="ltr">
            {user.email} · {t.auth.emailLinkedBadge}
          </p>
        </div>

        <button
          type="button"
          onClick={openAddForm}
          disabled={isBlocked}
          data-testid="open-add-listing-btn"
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{t.landlordDash.addBtn}</span>
        </button>
      </div>

      {isBlocked && (
        <div
          role="alert"
          data-testid="landlord-blocked-banner"
          className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-3 text-sm font-semibold text-rose-900"
        >
          <ShieldAlert className="w-5 h-5 text-rose-700 shrink-0" aria-hidden="true" />
          <span>{t.moderation.accountBlockedError}</span>
        </div>
      )}

      {/* Feedback Banner */}
      {feedbackType && (
        <div
          role="status"
          data-testid="landlord-feedback-banner"
          className="p-4 bg-teal-50 border border-teal-200 rounded-xl flex items-center justify-between gap-3 text-sm font-medium text-teal-900"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
            <span>
              {feedbackType === 'added'
                ? t.moderation.submittedPendingNotice
                : feedbackType === 'updated'
                ? t.moderation.submittedPendingNotice
                : t.landlordDash.deleteSuccess}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackType(null)}
            aria-label="Close"
            className="text-teal-800 hover:text-teal-950 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">{t.landlordDash.totalListings}</p>
          <p className="text-2xl font-extrabold text-slate-900 font-mono-num">
            {myListings.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">{t.landlordDash.activeListings}</p>
          <p className="text-2xl font-extrabold text-teal-700 font-mono-num">
            {myListings.filter((l) => l.status === 'approved' && l.available).length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">{t.landlordDash.totalInquiries}</p>
          <p className="text-2xl font-extrabold text-slate-900 font-mono-num">
            {incomingInquiries.length}
          </p>
        </div>
      </div>

      {/* Add / Edit Listing Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          data-testid="landlord-listing-form"
          className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-8"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="text-xl font-bold text-slate-900">
              {editingId ? t.landlordDash.formTitleEdit : t.landlordDash.formTitleAdd}
            </h2>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                resetForm();
              }}
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              {t.landlordDash.cancelEdit}
            </button>
          </div>

          {formErrors.length > 0 && (
            <div
              role="alert"
              data-testid="listing-form-errors"
              className="p-4 bg-rose-50 border border-rose-200 rounded-xl space-y-1.5 text-xs text-rose-900"
            >
              <p className="font-bold">{t.landlordDash.validationHeader}</p>
              <ul className="list-disc ps-5 space-y-1">
                {formErrors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label htmlFor="form-title-ar" className="block text-xs font-semibold text-slate-700">
                {t.landlordDash.fieldTitleAr}
              </label>
              <input
                id="form-title-ar"
                type="text"
                dir="rtl"
                value={titleAr}
                onChange={(e) => setTitleAr(e.target.value)}
                placeholder="مثال: ستوديو مجهز قرب كلية العلوم والتقنيات"
                className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="form-title-fr" className="block text-xs font-semibold text-slate-700">
                {t.landlordDash.fieldTitleFr}
              </label>
              <input
                id="form-title-fr"
                type="text"
                dir="ltr"
                value={titleFr}
                onChange={(e) => setTitleFr(e.target.value)}
                placeholder="Ex: Studio meublé proche de la FSTE"
                className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="form-desc-ar" className="block text-xs font-semibold text-slate-700">
                {t.landlordDash.fieldDescAr}
              </label>
              <textarea
                id="form-desc-ar"
                dir="rtl"
                rows={3}
                value={descriptionAr}
                onChange={(e) => setDescriptionAr(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="form-desc-fr" className="block text-xs font-semibold text-slate-700">
                {t.landlordDash.fieldDescFr}
              </label>
              <textarea
                id="form-desc-fr"
                dir="ltr"
                rows={3}
                value={descriptionFr}
                onChange={(e) => setDescriptionFr(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700"
              />
            </div>
          </div>

          {/* Pricing, Rooms, Property Type */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="space-y-1.5">
              <label htmlFor="form-price" className="block text-xs font-semibold text-slate-700">
                {t.landlordDash.fieldPrice}
              </label>
              <input
                id="form-price"
                type="number"
                min="100"
                step="50"
                value={priceMAD}
                onChange={(e) => setPriceMAD(e.target.value)}
                placeholder="1500"
                className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700 font-mono-num"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="form-rooms" className="block text-xs font-semibold text-slate-700">
                {t.landlordDash.fieldRooms}
              </label>
              <input
                id="form-rooms"
                type="number"
                min="1"
                max="12"
                value={rooms}
                onChange={(e) => setRooms(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700 font-mono-num"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="form-type" className="block text-xs font-semibold text-slate-700">
                {t.landlordDash.fieldType}
              </label>
              <select
                id="form-type"
                value={propertyType}
                onChange={(e) => setPropertyType(e.target.value as PropertyType)}
                className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700"
              >
                {PROPERTY_TYPES.map((pt) => (
                  <option key={pt} value={pt}>
                    {t.propertyTypes[pt]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* City (Locked to Errachidia) + District + Address */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4 border-t border-slate-100">
            <div className="space-y-1.5">
              <label htmlFor="form-city" className="block text-xs font-semibold text-slate-700">
                {t.landlordDash.fieldCity}
              </label>
              <input
                id="form-city"
                type="text"
                readOnly
                value={t.cityFixed}
                className="w-full px-3 py-2.5 text-sm bg-slate-100 text-slate-700 font-semibold border border-slate-200 rounded-lg cursor-not-allowed"
              />
              <p className="text-xs text-slate-500">{t.landlordDash.fieldCityLockedNote}</p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="form-district" className="block text-xs font-semibold text-slate-700">
                {t.landlordDash.fieldDistrict}
              </label>
              <select
                id="form-district"
                value={district}
                onChange={(e) => handleDistrictChange(e.target.value as DistrictId)}
                className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700"
              >
                {ERRACHIDIA_DISTRICTS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {lang === 'ar' ? d.nameAr : d.nameFr}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="form-address-ar" className="block text-xs font-semibold text-slate-700">
                {t.landlordDash.fieldAddressAr}
              </label>
              <input
                id="form-address-ar"
                type="text"
                dir="rtl"
                value={addressAr}
                onChange={(e) => setAddressAr(e.target.value)}
                placeholder="مثال: قرب مسجد النخيل، زنقة 12"
                className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="form-address-fr" className="block text-xs font-semibold text-slate-700">
                {t.landlordDash.fieldAddressFr}
              </label>
              <input
                id="form-address-fr"
                type="text"
                dir="ltr"
                value={addressFr}
                onChange={(e) => setAddressFr(e.target.value)}
                placeholder="Ex: Lotissement Ennakhil, rue 12"
                className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700"
              />
            </div>
          </div>

          {/* Interactive Map Pin Picker */}
          <div className="space-y-3 pt-4 border-t border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">{t.landlordDash.fieldMapTitle}</h3>
              <p className="text-xs text-slate-600">{t.landlordDash.fieldMapHint}</p>
            </div>
            <ErrachidiaMap
              lang={lang}
              t={t}
              mode="picker"
              pinCoordinates={coordinates}
              onPickCoordinates={(coords, nearest) => {
                setCoordinates(coords);
                setDistrict(nearest);
              }}
              heightClass="h-72"
            />
          </div>

          {/* Amenities */}
          <div className="space-y-3 pt-4 border-t border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">{t.landlordDash.fieldAmenities}</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {AMENITIES.map((am) => (
                <label
                  key={am}
                  className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={amenities.includes(am)}
                    onChange={() => toggleAmenity(am)}
                    className="w-4 h-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
                  />
                  <span>{t.amenities[am]}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Photos & Videos Upload (Strictly JPG/PNG/WEBP + MP4) */}
          <div className="space-y-4 pt-4 border-t border-slate-100">
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-slate-900">{t.landlordDash.fieldMediaTitle}</h3>
              <p className="text-xs text-slate-600">{t.moderation.mediaFormatsHint}</p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer transition-colors">
                <ImagePlus className="w-4 h-4 text-teal-700" aria-hidden="true" />
                <span>{t.landlordDash.uploadPhotosBtn}</span>
                <input
                  type="file"
                  data-testid="upload-photos-input"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  multiple
                  disabled={uploadingMedia}
                  onChange={handlePhotoUpload}
                  className="sr-only"
                />
              </label>

              <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer transition-colors">
                <Film className="w-4 h-4 text-teal-700" aria-hidden="true" />
                <span>{t.landlordDash.uploadVideosBtn}</span>
                <input
                  type="file"
                  data-testid="upload-videos-input"
                  accept=".mp4,video/mp4"
                  multiple
                  disabled={uploadingMedia}
                  onChange={handleVideoUpload}
                  className="sr-only"
                />
              </label>

              {uploadingMedia && (
                <span className="text-xs font-medium text-teal-800">
                  {t.moderation.uploadingMedia}
                </span>
              )}
            </div>

            {mediaErrors.length > 0 && (
              <div
                role="alert"
                data-testid="media-upload-errors"
                className="p-3 bg-rose-50 border border-rose-200 rounded-lg space-y-1 text-xs text-rose-900"
              >
                {mediaErrors.map((err, i) => (
                  <p key={i}>{err}</p>
                ))}
              </div>
            )}

            {photos.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {photos.map((src, idx) => (
                  <div
                    key={`${src}-${idx}`}
                    className="relative aspect-[4/3] rounded-lg overflow-hidden border border-slate-200 bg-slate-100"
                  >
                    <img
                      src={src}
                      alt={`Photo ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label={t.landlordDash.removeMedia}
                      className="absolute top-1.5 end-1.5 px-2 py-1 text-xs font-semibold bg-white/95 text-rose-700 rounded shadow-xs cursor-pointer"
                    >
                      {t.landlordDash.removeMedia}
                    </button>
                  </div>
                ))}
              </div>
            )}

            {videos.length > 0 && (
              <div className="space-y-2">
                {videos.map((v) => (
                  <div
                    key={v.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Film className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
                      <span className="font-medium text-slate-800 truncate">
                        {lang === 'ar' ? v.captionAr || v.captionFr : v.captionFr || v.captionAr}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setVideos((prev) => prev.filter((item) => item.id !== v.id))}
                      className="font-semibold text-rose-700 hover:underline cursor-pointer shrink-0 self-end sm:self-center"
                    >
                      {t.landlordDash.removeMedia}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Contact Sharing Preferences */}
          <div className="space-y-4 pt-4 border-t border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">{t.landlordDash.fieldContactTitle}</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="form-cname" className="block text-xs font-semibold text-slate-700">
                  {t.landlordDash.fieldContactName}
                </label>
                <input
                  id="form-cname"
                  type="text"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="form-chours" className="block text-xs font-semibold text-slate-700">
                  {t.landlordDash.fieldContactHours}
                </label>
                <input
                  id="form-chours"
                  type="text"
                  value={preferredHours}
                  onChange={(e) => setPreferredHours(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700"
                />
              </div>

              <div className="space-y-1.5 p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="form-cphone" className="text-xs font-semibold text-slate-700">
                    {t.landlordDash.fieldContactPhone}
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sharePhone}
                      onChange={(e) => setSharePhone(e.target.checked)}
                      className="rounded border-slate-300 text-teal-700"
                    />
                    <span>{t.landlordDash.shareToggleLabel}</span>
                  </label>
                </div>
                <input
                  id="form-cphone"
                  type="tel"
                  dir="ltr"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg font-mono-num"
                />
              </div>

              <div className="space-y-1.5 p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="form-cwa" className="text-xs font-semibold text-slate-700">
                    {t.landlordDash.fieldContactWhatsapp}
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={shareWhatsapp}
                      onChange={(e) => setShareWhatsapp(e.target.checked)}
                      className="rounded border-slate-300 text-teal-700"
                    />
                    <span>{t.landlordDash.shareToggleLabel}</span>
                  </label>
                </div>
                <input
                  id="form-cwa"
                  type="tel"
                  dir="ltr"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg font-mono-num"
                />
              </div>

              <div className="space-y-1.5 p-3 bg-slate-50 border border-slate-200 rounded-lg md:col-span-2">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="form-cemail" className="text-xs font-semibold text-slate-700">
                    {t.landlordDash.fieldContactEmail}
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={shareEmail}
                      onChange={(e) => setShareEmail(e.target.checked)}
                      className="rounded border-slate-300 text-teal-700"
                    />
                    <span>{t.landlordDash.shareToggleLabel}</span>
                  </label>
                </div>
                <input
                  id="form-cemail"
                  type="email"
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </div>

          {/* Mandatory Legal Compliance Agreement */}
          <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-xl space-y-2">
            <label className="flex items-start gap-3 text-xs sm:text-sm text-slate-800 cursor-pointer leading-relaxed">
              <input
                type="checkbox"
                data-testid="legal-agreement-checkbox"
                checked={legalConfirmed}
                onChange={(e) => setLegalConfirmed(e.target.checked)}
                className="mt-1 w-4 h-4 rounded border-slate-400 text-teal-700 focus:ring-teal-700 shrink-0"
              />
              <span className="font-medium">{t.moderation.legalAgreementLabel}</span>
            </label>
            <div className="ps-7">
              <button
                type="button"
                onClick={() => setTermsOpen(true)}
                className="text-xs font-semibold text-teal-800 underline hover:text-teal-900 cursor-pointer"
              >
                {t.footer.termsLink}
              </button>
            </div>
          </div>

          <TermsPrivacyModal
            open={termsOpen}
            lang={lang}
            t={t}
            onClose={() => setTermsOpen(false)}
          />

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                resetForm();
              }}
              className="px-4 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              {t.landlordDash.cancelEdit}
            </button>
            <button
              type="submit"
              disabled={isSubmitting || uploadingMedia}
              data-testid="submit-listing-btn"
              className="px-6 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {editingId ? t.landlordDash.submitUpdate : t.landlordDash.submitAdd}
            </button>
          </div>
        </form>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('listings')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
            activeTab === 'listings'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {t.landlordDash.myListingsTab} ({myListings.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('inquiries')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
            activeTab === 'inquiries'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {t.landlordDash.inquiriesTab} ({incomingInquiries.length})
        </button>
      </div>

      {/* Listings Management List */}
      {activeTab === 'listings' ? (
        myListings.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
            <h2 className="text-lg font-bold text-slate-900">{t.landlordDash.noListingsTitle}</h2>
            <p className="text-sm text-slate-600">{t.landlordDash.noListingsDesc}</p>
            <button
              type="button"
              disabled={isBlocked}
              onClick={openAddForm}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-lg cursor-pointer"
            >
              {t.landlordDash.addBtn}
            </button>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
            {myListings.map((item) => {
              const { title } = getLocalizedListingText(item, lang);
              return (
                <div
                  key={item.id}
                  data-testid={`landlord-listing-row-${item.id}`}
                  className="p-5 space-y-3"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className="w-24 aspect-[4/3] rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0 flex items-center justify-center">
                        {item.photos[0] ? (
                          <img
                            src={item.photos[0]}
                            alt={title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Building2 className="w-6 h-6 text-teal-700" aria-hidden="true" />
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          {renderStatusBadge(item)}
                          <span className="inline-flex items-center gap-1 text-teal-800 font-semibold">
                            <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                            {getDistrictLabel(item.district, lang)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{t.propertyTypes[item.propertyType]}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num font-bold text-slate-900">
                            {formatPriceMAD(item.priceMAD, lang)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              item.available
                                ? 'text-teal-700 font-semibold'
                                : 'text-amber-700 font-semibold'
                            }
                          >
                            {item.available ? t.card.available : t.card.unavailable}
                          </span>
                        </div>

                        {item.status === 'approved' ? (
                          <button
                            type="button"
                            onClick={() => onSelectListing(item.id)}
                            className="text-base font-bold text-slate-900 hover:text-teal-800 text-start cursor-pointer"
                          >
                            {title}
                          </button>
                        ) : (
                          <p className="text-base font-bold text-slate-900">{title}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={isBlocked}
                        onClick={() =>
                          void onUpdateListing(item.id, { available: !item.available })
                        }
                        className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 rounded-lg cursor-pointer"
                      >
                        {t.landlordDash.toggleAvailable}
                      </button>
                      <button
                        type="button"
                        disabled={isBlocked}
                        onClick={() => openEditForm(item)}
                        aria-label={`${t.landlordDash.editBtn} ${title}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 disabled:opacity-50 rounded-lg cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.landlordDash.editBtn}</span>
                      </button>

                      {confirmDeleteId === item.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              void onDeleteListing(item.id);
                              setConfirmDeleteId(null);
                              setFeedbackType('deleted');
                            }}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-rose-700 hover:bg-rose-800 rounded-lg cursor-pointer"
                          >
                            {t.landlordDash.confirmYes}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg cursor-pointer"
                          >
                            {t.landlordDash.confirmNo}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(item.id)}
                          aria-label={`${t.landlordDash.deleteBtn} ${title}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.landlordDash.deleteBtn}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {item.status === 'rejected' && item.rejectionReason && (
                    <div
                      data-testid={`listing-rejection-reason-${item.id}`}
                      className="p-3 bg-rose-50 border border-rose-200 rounded-lg flex items-start gap-2 text-xs text-rose-900"
                    >
                      <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <span className="font-bold">{t.moderation.rejectionReasonTitle} </span>
                        <span>{item.rejectionReason}</span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )
      ) : incomingInquiries.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-600">
          {t.landlordDash.noInquiries}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
          {incomingInquiries.map((inq) => {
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
                    <span className="font-bold text-slate-900">{inq.studentName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num" dir="ltr">
                      {inq.studentPhone}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">{inq.moveInDate}</span>
                  </div>
                  <p className="text-xs font-semibold text-teal-800">{title}</p>
                  <p className="text-sm text-slate-700">{inq.message}</p>
                </div>

                <div className="shrink-0">
                  {inq.status === 'pending' ? (
                    <button
                      type="button"
                      onClick={() => onMarkInquiryReplied(inq.id)}
                      className="px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer"
                    >
                      {t.landlordDash.markReplied}
                    </button>
                  ) : (
                    <span className="text-xs font-semibold text-teal-700">
                      {t.studentDash.statusReplied}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
