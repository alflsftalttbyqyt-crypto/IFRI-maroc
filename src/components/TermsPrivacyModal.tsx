import { FileText, ShieldCheck, X } from 'lucide-react';
import { Language } from '../types/housing';
import { Translations } from '../i18n/translations';

interface TermsPrivacyModalProps {
  open: boolean;
  lang: Language;
  t: Translations;
  onClose: () => void;
}

export function TermsPrivacyModal({
  open,
  lang,
  t,
  onClose,
}: TermsPrivacyModalProps) {
  if (!open) return null;

  const sections = [
    {
      title: t.legal.section1Title,
      body: t.legal.section1Body,
    },
    {
      title: t.legal.section2Title,
      body: t.legal.section2Body,
    },
    {
      title: t.legal.section3Title,
      body: t.legal.section3Body,
    },
    {
      title: t.legal.section4Title,
      body: t.legal.section4Body,
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="terms-privacy-modal-title"
      data-testid="terms-privacy-modal"
      className="fixed inset-0 z-[10000] bg-slate-950/75 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        dir={lang === 'ar' ? 'rtl' : 'ltr'}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[85vh] flex flex-col bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 bg-slate-50/70">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4 text-teal-700" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="terms-privacy-modal-title"
                className="text-base sm:text-lg font-extrabold text-slate-900 truncate"
              >
                {t.legal.modalTitle}
              </h2>
              <p className="text-xs text-slate-500">{t.legal.lastUpdated}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.legal.closeBtn}
            data-testid="terms-modal-close-btn"
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          <div className="p-3.5 bg-teal-50 border border-teal-200 rounded-xl flex items-start gap-2.5 text-xs text-teal-950 leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{t.legal.introNotice}</span>
          </div>

          {sections.map((sec, idx) => (
            <section key={idx} className="space-y-1.5 border-b border-slate-100 pb-4 last:border-b-0">
              <h3 className="text-sm font-bold text-slate-900">{sec.title}</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                {sec.body}
              </p>
            </section>
          ))}
        </div>

        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50/70 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs sm:text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer"
          >
            {t.legal.closeBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
