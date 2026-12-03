import { useState } from 'react';
import { Globe } from 'lucide-react';
import { Language, User, UserRole } from '../types/housing';
import { Translations } from '../i18n/translations';
import { AuthView } from './AuthView';
import { DirectorProfileModal } from './DirectorProfileModal';
import { TermsPrivacyModal } from './TermsPrivacyModal';
import { PWAInstallButton } from './PWAInstallButton';

interface AuthGateViewProps {
  mode: 'login' | 'register' | 'forgot-password';
  lang: Language;
  t: Translations;
  users: User[];
  defaultRole: UserRole;
  externalStatusMessage: string;
  onToggleLanguage: () => void;
  onSwitchMode: (mode: 'login' | 'register' | 'forgot-password') => void;
  onAuthSuccess: (user: User, isNewAccount: boolean) => void;
  onResetPassword: (email: string, passwordHash: string, role: UserRole) => void;
}

export function AuthGateView({
  mode,
  lang,
  t,
  users,
  defaultRole,
  externalStatusMessage,
  onToggleLanguage,
  onSwitchMode,
  onAuthSuccess,
  onResetPassword,
}: AuthGateViewProps) {
  const [directorOpen, setDirectorOpen] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);

  return (
    <div
      data-testid="pre-entry-auth-gate"
      className="relative min-h-screen flex flex-col bg-slate-950 text-slate-900 overflow-x-hidden"
    >
      {/* Background Photo & Readability Scrim */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
        <img
          src="/assets/aistudio/WhatsApp_Image_2026-11-28_at_16.52.07_2ac2bf7d.jpeg"
          alt=""
          className="w-full h-full object-cover object-[50%_58%]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/55 via-slate-950/45 to-slate-950/75" />
      </div>

      {/* Minimal Gate Header */}
      <header className="relative z-10 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <span
            dir="ltr"
            className="inline-flex items-baseline gap-2 whitespace-nowrap select-none"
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
          </span>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton lang={lang} t={t} compact />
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
          </div>
        </div>
      </header>

      {/* Main Split Entry Gate */}
      <main className="relative z-10 flex-1 flex items-center">
        <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-3">
              <p className="text-xs font-semibold text-teal-200 tracking-wide drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)]">
                {t.hero.kicker}
              </p>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-white leading-[1.2] text-balance drop-shadow-[0_2px_12px_rgba(0,0,0,0.8)]">
                {t.auth.gateHeadline}
              </h1>
              <p className="text-sm sm:text-base text-slate-100 leading-relaxed max-w-lg drop-shadow-[0_1px_8px_rgba(0,0,0,0.85)]">
                {t.auth.gateSubtitle}
              </p>
            </div>
          </div>

          <div className="lg:col-span-6">
            <AuthView
              key={`gate-${mode}-${defaultRole}`}
              mode={mode}
              lang={lang}
              t={t}
              users={users}
              defaultRole={defaultRole}
              externalStatusMessage={mode === 'login' ? externalStatusMessage : ''}
              embedded={true}
              onSwitchMode={onSwitchMode}
              onAuthSuccess={onAuthSuccess}
              onResetPassword={onResetPassword}
            />
          </div>
        </div>
      </main>

      <footer className="relative z-10 border-t border-white/15 bg-slate-950/75">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-200">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setDirectorOpen(true)}
              data-testid="director-trigger-footer"
              aria-label={t.director.openAriaLabel}
              className="group inline-flex items-center gap-2 pe-3 ps-1 py-1 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 hover:border-teal-300/60 transition-all cursor-pointer"
            >
              <span className="w-7 h-7 rounded-full overflow-hidden ring-2 ring-amber-300/70 bg-[#FDF8F1] shrink-0">
                <img
                  src="/assets/aistudio/WhatsApp_Image_2026-11-28_at_16.39.00_3bb89fba.jpeg"
                  alt=""
                  className="w-full h-full object-cover object-[50%_40%]"
                />
              </span>
              <span className="text-xs font-bold text-white group-hover:text-teal-200 transition-colors">
                {t.director.roleBadge}
              </span>
            </button>

            <span>{t.footer.rights}</span>
            <button
              type="button"
              onClick={() => setTermsOpen(true)}
              data-testid="gate-terms-btn"
              className="underline text-slate-100 hover:text-teal-300 cursor-pointer"
            >
              {t.footer.termsLink}
            </button>
          </div>
          <span className="text-teal-300 font-medium">{t.footer.scope}</span>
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
    </div>
  );
}
