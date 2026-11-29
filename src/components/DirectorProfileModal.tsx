import { useEffect } from 'react';
import {
  Calendar,
  GraduationCap,
  Mail,
  MapPin,
  MessageCircle,
  Share2,
  User as UserIcon,
  X,
} from 'lucide-react';
import { Language } from '../types/housing';
import { Translations } from '../i18n/translations';

interface DirectorProfileModalProps {
  open: boolean;
  lang: Language;
  t: Translations;
  onClose: () => void;
}

export function DirectorProfileModal({
  open,
  lang,
  t,
  onClose,
}: DirectorProfileModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="director-modal-title"
      data-testid="director-profile-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl">
        {/* Header Band */}
        <div className="p-5 sm:p-6 bg-slate-50 border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-full bg-teal-700 text-white font-bold text-base flex items-center justify-center shrink-0 ring-4 ring-teal-100">
              LO
            </div>
            <div className="min-w-0 space-y-0.5">
              <p className="text-xs font-semibold text-teal-800">{t.director.roleBadge}</p>
              <h2
                id="director-modal-title"
                className="text-lg font-extrabold text-slate-900 truncate"
                dir="ltr"
              >
                {t.director.displayName}
              </h2>
              <p className="text-xs text-slate-500">{t.director.modalTitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.director.closeBtn}
            data-testid="director-modal-close-icon"
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 rounded-lg transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Profile Content */}
        <div className="relative bg-slate-50">
          <div className="relative z-10 max-h-[72vh] overflow-y-auto p-5 sm:p-6 space-y-4">
            {/* Academic Bio */}
            <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs flex items-start gap-3">
              <GraduationCap className="w-5 h-5 text-teal-800 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-sm font-semibold text-slate-950 leading-relaxed">
                {t.director.bio}
              </p>
            </div>

            {/* Personal Info Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-white border border-slate-200 shadow-xs space-y-1">
                <p className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                  <UserIcon className="w-3.5 h-3.5 text-teal-800" aria-hidden="true" />
                  <span>{t.director.fullNameLabel}</span>
                </p>
                <p className="text-sm font-extrabold text-slate-950">{t.director.fullNameValue}</p>
              </div>

              <div className="p-3.5 rounded-xl bg-white border border-slate-200 shadow-xs space-y-1">
                <p className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-teal-800" aria-hidden="true" />
                  <span>{t.director.birthDateLabel}</span>
                </p>
                <p className="text-sm font-extrabold font-mono-num text-slate-950" dir="ltr">
                  20 / 02 / 2005
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-white border border-slate-200 shadow-xs sm:col-span-2 space-y-1">
                <p className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-teal-800" aria-hidden="true" />
                  <span>{t.director.locationLabel}</span>
                </p>
                <p className="text-sm font-extrabold tracking-wide text-slate-950" dir="ltr">
                  ERRACHIDIA - MIDELT - ANEMZI
                </p>
              </div>
            </div>

            {/* Contact & Social Channels */}
            <div className="space-y-2.5 pt-2 border-t border-slate-200">
              <a
                href="https://wa.me/212623373467"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white border border-slate-200 shadow-xs hover:border-teal-600 transition-colors"
              >
                <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-800">
                  <MessageCircle className="w-4 h-4 text-teal-800" aria-hidden="true" />
                  <span>{t.director.whatsappLabel}</span>
                </span>
                <span className="text-sm font-extrabold font-mono-num text-slate-950" dir="ltr">
                  0623373467
                </span>
              </a>

              <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white border border-slate-200 shadow-xs">
                <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-800">
                  <Share2 className="w-4 h-4 text-teal-800" aria-hidden="true" />
                  <span>{t.director.facebookLabel}</span>
                </span>
                <span className="text-sm font-extrabold text-slate-950" dir="ltr">
                  LAHCEN OUKHOUAOU
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white border border-slate-200 shadow-xs">
                <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-800">
                  <Share2 className="w-4 h-4 text-teal-800" aria-hidden="true" />
                  <span>{t.director.instagramLabel}</span>
                </span>
                <span className="text-sm font-extrabold text-slate-950" dir="ltr">
                  LAHCEN OUKHOUAOU
                </span>
              </div>

              <a
                href="mailto:lhcenoukhwawou500@gmail.com"
                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white border border-slate-200 shadow-xs hover:border-teal-600 transition-colors"
              >
                <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-800">
                  <Mail className="w-4 h-4 text-teal-800" aria-hidden="true" />
                  <span>{t.director.emailLabel}</span>
                </span>
                <span className="text-sm font-extrabold text-teal-900 break-all" dir="ltr">
                  lhcenoukhwawou500@gmail.com
                </span>
              </a>
            </div>
          </div>
        </div>

        {/* Footer Action */}
        <div className="px-5 sm:px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            data-testid="director-modal-close-btn"
            className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer"
          >
            {lang === 'ar' ? t.director.closeBtn : t.director.closeBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
