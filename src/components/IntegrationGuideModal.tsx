import { Database, Image, Map, X } from 'lucide-react';
import { Translations } from '../i18n/translations';

interface IntegrationGuideModalProps {
  open: boolean;
  t: Translations;
  onClose: () => void;
}

export function IntegrationGuideModal({ open, t, onClose }: IntegrationGuideModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="integration-modal-title"
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <h2 id="integration-modal-title" className="text-xl font-bold text-slate-900">
              {t.integration.title}
            </h2>
            <p className="text-sm text-slate-600">{t.integration.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.integration.closeBtn}
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-5">
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Database className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
              <h3>{t.integration.dbTitle}</h3>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {t.integration.dbDesc}
            </p>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Image className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
              <h3>{t.integration.mediaTitle}</h3>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {t.integration.mediaDesc}
            </p>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Map className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
              <h3>{t.integration.mapsTitle}</h3>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {t.integration.mapsDesc}
            </p>
          </div>

          <p className="text-xs font-medium text-teal-800">{t.integration.demoNotice}</p>
        </div>

        <div className="flex justify-end pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer"
          >
            {t.integration.closeBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
