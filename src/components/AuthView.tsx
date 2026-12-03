import { FormEvent, useState } from 'react';
import { CheckCircle2, Eye, EyeOff, KeyRound, Mail, ShieldCheck } from 'lucide-react';
import { Language, User, UserRole } from '../types/housing';
import { Translations } from '../i18n/translations';
import { checkUserBlockedOnServer } from '../services/integrationHooks';
import { signInWithGoogleRole } from '../services/firestoreService';
import {
  hashUserPassword,
  isValidEmail,
  validateRegistrationInput,
} from '../utils/listings';

interface AuthViewProps {
  mode: 'login' | 'register' | 'forgot-password';
  lang: Language;
  t: Translations;
  users: User[];
  defaultRole?: UserRole;
  externalStatusMessage?: string;
  embedded?: boolean;
  onSwitchMode: (mode: 'login' | 'register' | 'forgot-password') => void;
  onAuthSuccess: (user: User, isNewAccount: boolean) => void;
  onResetPassword: (email: string, passwordHash: string, role: UserRole) => void;
}

export function AuthView({
  mode,
  lang,
  t,
  users,
  defaultRole = 'student',
  externalStatusMessage = '',
  embedded = false,
  onSwitchMode,
  onAuthSuccess,
  onResetPassword,
}: AuthViewProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('@gmail.com');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<UserRole>(defaultRole);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  // Server-backed Email Verification state for new account creation
  const [pendingUser, setPendingUser] = useState<User | null>(null);
  const [enteredCode, setEnteredCode] = useState('');
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [isVerifyingCode, setIsVerifyingCode] = useState(false);

  // Server-backed Password Recovery state
  const [resetPendingEmail, setResetPendingEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isGoogleSigningIn, setIsGoogleSigningIn] = useState(false);

  const handleGoogleSignIn = async () => {
    if (isGoogleSigningIn || isSendingCode) return;
    setError('');
    setStatusMessage('');
    setIsGoogleSigningIn(true);
    try {
      const res = await signInWithGoogleRole(role);
      if (!res.ok) {
        setError(res.blocked ? t.moderation.accountBlockedError : t.auth.googlePopupError);
        return;
      }
      if (await checkUserBlockedOnServer(res.user.email, res.user.id)) {
        setError(t.moderation.accountBlockedError);
        return;
      }
      onAuthSuccess(res.user, res.isNewAccount);
    } finally {
      setIsGoogleSigningIn(false);
    }
  };

  const requestEmailCode = async (
    targetEmail: string,
    targetName: string,
    purpose: 'register' | 'reset' = 'register'
  ): Promise<boolean> => {
    setIsSendingCode(true);
    setError('');
    try {
      const response = await fetch('/api/auth/send-verification-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: targetEmail,
          name: targetName,
          lang,
          purpose,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };
      if (!response.ok || !data.ok) {
        setStatusMessage('');
        setError(data.error || t.auth.sendErrorGeneric);
        return false;
      }
      return true;
    } catch {
      setStatusMessage('');
      setError(t.auth.sendErrorGeneric);
      return false;
    } finally {
      setIsSendingCode(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (mode === 'forgot-password') {
      if (!email.trim() || email.trim() === '@gmail.com') {
        setError(t.auth.validationRequired);
        return;
      }
      if (!isValidEmail(email)) {
        setError(t.auth.validationEmail);
        return;
      }

      const normalizedEmail = email.trim().toLowerCase();
      const matched = users.find((u) => u.email.toLowerCase() === normalizedEmail);
      const sent = await requestEmailCode(
        normalizedEmail,
        matched?.name || normalizedEmail.split('@')[0],
        'reset'
      );
      if (!sent) {
        return;
      }

      setEnteredCode('');
      setNewPassword('');
      setConfirmPassword('');
      setStatusMessage(t.auth.forgotCodeSent);
      setResetPendingEmail(normalizedEmail);
      return;
    }

    if (mode === 'register') {
      const regError = validateRegistrationInput(
        {
          name,
          email,
          phone,
          password,
          existingEmails: users.map((u) => u.email),
        },
        lang
      );
      if (regError) {
        setError(regError);
        return;
      }

      const normalizedEmail = email.trim().toLowerCase();
      if (await checkUserBlockedOnServer(normalizedEmail)) {
        setError(t.moderation.accountBlockedError);
        return;
      }
      const trimmedName = name.trim();
      const sent = await requestEmailCode(normalizedEmail, trimmedName, 'register');
      if (!sent) {
        return;
      }

      const passwordHash = await hashUserPassword(normalizedEmail, password);
      const draftUser: User = {
        id: `user-${Date.now()}`,
        name: trimmedName,
        email: normalizedEmail,
        emailVerified: true,
        phone: phone.trim(),
        role,
        passwordHash,
      };
      setEnteredCode('');
      setStatusMessage(t.auth.codeSentSuccess);
      setPendingUser(draftUser);
      return;
    }

    // Login Mode: requires valid email and password
    if (!email.trim() || email.trim() === '@gmail.com' || !password.trim()) {
      setError(t.auth.validationRequired);
      return;
    }
    if (!isValidEmail(email)) {
      setError(t.auth.validationEmail);
      return;
    }
    if (password.length < 6) {
      setError(t.auth.validationPassword);
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const matched = users.find((u) => u.email.toLowerCase() === normalizedEmail);
    if (await checkUserBlockedOnServer(normalizedEmail, matched?.id)) {
      setError(t.moderation.accountBlockedError);
      return;
    }
    const enteredHash = await hashUserPassword(normalizedEmail, password);

    if (matched?.passwordHash && matched.passwordHash !== enteredHash) {
      setError(t.auth.wrongPassword);
      return;
    }

    setError('');
    if (matched) {
      onAuthSuccess(
        {
          ...matched,
          emailVerified: true,
          passwordHash: matched.passwordHash || enteredHash,
        },
        false
      );
    } else {
      const loggedUser: User = {
        id: `user-${Date.now()}`,
        name: normalizedEmail.split('@')[0],
        email: normalizedEmail,
        emailVerified: true,
        phone: '0660-000-000',
        role,
        passwordHash: enteredHash,
      };
      onAuthSuccess(loggedUser, true);
    }
  };

  const handleVerifyEmailCode = async (e: FormEvent) => {
    e.preventDefault();
    if (!pendingUser || isVerifyingCode) return;

    const cleanCode = enteredCode.trim();
    if (!/^\d{6}$/.test(cleanCode)) {
      setError(t.auth.invalidCodeError);
      return;
    }

    setIsVerifyingCode(true);
    setError('');
    try {
      const response = await fetch('/api/auth/verify-email-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: pendingUser.email,
          code: cleanCode,
          lang,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        verified?: boolean;
        error?: string;
      };
      if (!response.ok || !data.ok || !data.verified) {
        setError(data.error || t.auth.invalidCodeError);
        return;
      }

      setError('');
      setStatusMessage('');
      onAuthSuccess(pendingUser, true);
    } catch {
      setError(t.auth.invalidCodeError);
    } finally {
      setIsVerifyingCode(false);
    }
  };

  const handleConfirmPasswordReset = async (e: FormEvent) => {
    e.preventDefault();
    if (!resetPendingEmail || isVerifyingCode) return;

    const cleanCode = enteredCode.trim();
    if (!/^\d{6}$/.test(cleanCode)) {
      setError(t.auth.invalidCodeError);
      return;
    }
    if (newPassword.length < 6) {
      setError(t.auth.validationPassword);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(t.auth.passwordMismatch);
      return;
    }

    setIsVerifyingCode(true);
    setError('');
    try {
      const response = await fetch('/api/auth/verify-email-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: resetPendingEmail,
          code: cleanCode,
          lang,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        verified?: boolean;
        error?: string;
      };
      if (!response.ok || !data.ok || !data.verified) {
        setError(data.error || t.auth.invalidCodeError);
        return;
      }

      const newHash = await hashUserPassword(resetPendingEmail, newPassword);
      const targetEmail = resetPendingEmail;
      setError('');
      setStatusMessage('');
      setResetPendingEmail('');
      setEnteredCode('');
      setNewPassword('');
      setConfirmPassword('');
      onResetPassword(targetEmail, newHash, role);
    } catch {
      setError(t.auth.invalidCodeError);
    } finally {
      setIsVerifyingCode(false);
    }
  };

  const handleResendCode = async () => {
    if (!pendingUser || isSendingCode) return;
    setStatusMessage('');
    const sent = await requestEmailCode(pendingUser.email, pendingUser.name, 'register');
    if (sent) {
      setEnteredCode('');
      setStatusMessage(t.auth.codeResentSuccess);
    }
  };

  const handleResendResetCode = async () => {
    if (!resetPendingEmail || isSendingCode) return;
    setStatusMessage('');
    const matched = users.find((u) => u.email.toLowerCase() === resetPendingEmail);
    const sent = await requestEmailCode(
      resetPendingEmail,
      matched?.name || resetPendingEmail.split('@')[0],
      'reset'
    );
    if (sent) {
      setEnteredCode('');
      setStatusMessage(t.auth.codeResentSuccess);
    }
  };

  const wrapperClass = embedded ? 'w-full' : 'max-w-lg mx-auto px-4 sm:px-6 py-12';
  const decorativeLayers = (
    <>
      <div aria-hidden="true" className="auth-card-top-ribbon absolute inset-x-0 top-0 h-1.5 z-10" />
      <div
        aria-hidden="true"
        className="auth-orb-a pointer-events-none absolute -top-12 -start-10 w-44 h-44 rounded-full bg-gradient-to-br from-sky-300/25 via-emerald-200/20 to-transparent blur-2xl"
      />
      <div
        aria-hidden="true"
        className="auth-orb-b pointer-events-none absolute -bottom-14 -end-10 w-48 h-48 rounded-full bg-gradient-to-tr from-amber-200/25 via-teal-200/20 to-transparent blur-2xl"
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 120 120"
        className="pointer-events-none absolute -bottom-4 -end-4 w-32 h-32 text-teal-700 opacity-[0.06]"
        fill="none"
      >
        <rect x="30" y="30" width="60" height="60" stroke="currentColor" strokeWidth="1.5" />
        <rect
          x="30"
          y="30"
          width="60"
          height="60"
          transform="rotate(45 60 60)"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <circle cx="60" cy="60" r="14" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    </>
  );

  if (mode === 'register' && pendingUser) {
    return (
      <div className={wrapperClass}>
        <div className="relative">
          <div
            aria-hidden="true"
            className="auth-ambient-glow absolute -inset-1.5 rounded-[20px] blur-md opacity-70 pointer-events-none"
          />
          <div className="auth-card-frame relative rounded-2xl p-[2.5px] shadow-[0_18px_42px_-18px_rgba(15,118,110,0.38)]">
            <div className="relative overflow-hidden bg-white/95 backdrop-blur-md rounded-[14px] p-6 sm:p-8">
              {decorativeLayers}
              <div className="relative z-10 space-y-6">
          <div className="space-y-2">
            <div className="w-11 h-11 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-teal-700" aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900">{t.auth.verifyTitle}</h1>
            <p className="text-sm text-slate-600">{t.auth.verifySubtitle}</p>
            <p className="text-sm font-mono-num font-bold text-teal-800" dir="ltr">
              {pendingUser.email}
            </p>
            <p className="text-xs text-slate-500">{t.auth.codeExpiryHint}</p>
          </div>

          {statusMessage && (
            <div
              role="status"
              data-testid="email-sent-status"
              className="p-3.5 text-xs font-medium text-teal-900 bg-teal-50 border border-teal-200 rounded-lg flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
              <span>{statusMessage}</span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="p-3 text-xs font-medium text-rose-800 bg-rose-50 border border-rose-200 rounded-lg"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleVerifyEmailCode} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="verify-code-input" className="block text-xs font-semibold text-slate-700">
                {t.auth.verifyCodeLabel}
              </label>
              <input
                id="verify-code-input"
                type="text"
                inputMode="numeric"
                dir="ltr"
                maxLength={6}
                value={enteredCode}
                onChange={(e) => setEnteredCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="123456"
                className="w-full px-3 py-2.5 text-base font-mono-num tracking-widest bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700"
              />
            </div>

            <button
              type="submit"
              disabled={isVerifyingCode || isSendingCode}
              data-testid="confirm-email-code-btn"
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {isVerifyingCode ? t.auth.verifyingBtn : t.auth.verifyBtn}
            </button>
          </form>

          <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={isSendingCode}
              onClick={handleResendCode}
              className="font-semibold text-teal-800 hover:underline disabled:opacity-60 cursor-pointer"
            >
              {isSendingCode ? t.auth.sendingCodeBtn : t.auth.resendBtn}
            </button>
            <button
              type="button"
              onClick={() => {
                setPendingUser(null);
                setError('');
                setStatusMessage('');
              }}
              className="font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              {t.auth.backToEditEmail}
            </button>
          </div>
            </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'forgot-password' && resetPendingEmail) {
    return (
      <div className={wrapperClass}>
        <div className="relative">
          <div
            aria-hidden="true"
            className="auth-ambient-glow absolute -inset-1.5 rounded-[20px] blur-md opacity-70 pointer-events-none"
          />
          <div className="auth-card-frame relative rounded-2xl p-[2.5px] shadow-[0_18px_42px_-18px_rgba(15,118,110,0.38)]">
            <div className="relative overflow-hidden bg-white/95 backdrop-blur-md rounded-[14px] p-6 sm:p-8">
              {decorativeLayers}
              <div className="relative z-10 space-y-6">
          <div className="space-y-2">
            <div className="w-11 h-11 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center">
              <KeyRound className="w-5 h-5 text-teal-700" aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900">{t.auth.forgotTitle}</h1>
            <p className="text-sm text-slate-600">{t.auth.verifySubtitle}</p>
            <p className="text-sm font-mono-num font-bold text-teal-800" dir="ltr">
              {resetPendingEmail}
            </p>
            <p className="text-xs text-slate-500">{t.auth.codeExpiryHint}</p>
          </div>

          {statusMessage && (
            <div
              role="status"
              data-testid="reset-email-sent-status"
              className="p-3.5 text-xs font-medium text-teal-900 bg-teal-50 border border-teal-200 rounded-lg flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
              <span>{statusMessage}</span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="p-3 text-xs font-medium text-rose-800 bg-rose-50 border border-rose-200 rounded-lg"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleConfirmPasswordReset} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="reset-code-input" className="block text-xs font-semibold text-slate-700">
                {t.auth.verifyCodeLabel}
              </label>
              <input
                id="reset-code-input"
                data-testid="reset-code-input"
                type="text"
                inputMode="numeric"
                dir="ltr"
                maxLength={6}
                value={enteredCode}
                onChange={(e) => setEnteredCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="123456"
                className="w-full px-3 py-2.5 text-base font-mono-num tracking-widest bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reset-new-password" className="block text-xs font-semibold text-slate-700">
                {t.auth.newPasswordLabel}
              </label>
              <input
                id="reset-new-password"
                data-testid="reset-new-password"
                type="password"
                dir="ltr"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••"
                className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reset-confirm-password" className="block text-xs font-semibold text-slate-700">
                {t.auth.confirmPasswordLabel}
              </label>
              <input
                id="reset-confirm-password"
                data-testid="reset-confirm-password"
                type="password"
                dir="ltr"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••"
                className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700"
              />
            </div>

            <button
              type="submit"
              disabled={isVerifyingCode || isSendingCode}
              data-testid="confirm-password-reset-btn"
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {isVerifyingCode ? t.auth.resettingPasswordBtn : t.auth.resetPasswordBtn}
            </button>
          </form>

          <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={isSendingCode}
              onClick={handleResendResetCode}
              className="font-semibold text-teal-800 hover:underline disabled:opacity-60 cursor-pointer"
            >
              {isSendingCode ? t.auth.sendingCodeBtn : t.auth.resendBtn}
            </button>
            <button
              type="button"
              onClick={() => {
                setResetPendingEmail('');
                setError('');
                setStatusMessage('');
              }}
              className="font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              {t.auth.backToEditEmail}
            </button>
          </div>
            </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const displayedStatus = statusMessage || externalStatusMessage;
  const headingTitle =
    mode === 'login'
      ? t.auth.loginTitle
      : mode === 'register'
      ? t.auth.registerTitle
      : t.auth.forgotTitle;
  const headingSubtitle =
    mode === 'login'
      ? t.auth.loginSubtitle
      : mode === 'register'
      ? t.auth.registerSubtitle
      : t.auth.forgotSubtitle;

  return (
    <div className={wrapperClass}>
      <div className="relative">
        <div
          aria-hidden="true"
          className="auth-ambient-glow absolute -inset-1.5 rounded-[20px] blur-md opacity-70 pointer-events-none"
        />
        <div className="auth-card-frame relative rounded-2xl p-[2.5px] shadow-[0_18px_42px_-18px_rgba(15,118,110,0.38)]">
          <div className="relative overflow-hidden bg-white/95 backdrop-blur-md rounded-[14px] p-6 sm:p-8">
            {decorativeLayers}
            <div className="relative z-10 space-y-6">
            {mode !== 'forgot-password' && (
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100/90 rounded-lg border border-slate-200/70">
                <button
                  type="button"
                  data-testid="auth-tab-login"
                  onClick={() => {
                    setError('');
                    setStatusMessage('');
                    setPendingUser(null);
                    setResetPendingEmail('');
                    onSwitchMode('login');
                  }}
                  className={`py-2 px-3 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                    mode === 'login'
                      ? 'bg-white text-teal-800 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.auth.gateTabLogin}
                </button>
            <button
              type="button"
              data-testid="auth-tab-register"
              onClick={() => {
                setError('');
                setStatusMessage('');
                setPendingUser(null);
                setResetPendingEmail('');
                onSwitchMode('register');
              }}
              className={`py-2 px-3 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                mode === 'register'
                  ? 'bg-white text-teal-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.auth.gateTabRegister}
            </button>
          </div>
        )}

        <div className="space-y-1.5">
          {mode === 'forgot-password' && (
            <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center mb-2">
              <KeyRound className="w-5 h-5 text-teal-700" aria-hidden="true" />
            </div>
          )}
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">{headingTitle}</h2>
          <p className="text-sm text-slate-600">{headingSubtitle}</p>
        </div>

        {mode === 'register' && (
          <div className="p-3 bg-teal-50 border border-teal-200 rounded-lg flex items-center gap-2.5 text-xs font-medium text-teal-900">
            <Mail className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
            <span>{t.auth.emailRequiredNotice}</span>
          </div>
        )}

        {displayedStatus && (
          <div
            role="status"
            data-testid="auth-status-banner"
            className="p-3.5 text-xs font-medium text-teal-900 bg-teal-50 border border-teal-200 rounded-lg flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
            <span>{displayedStatus}</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="p-3 text-xs font-medium text-rose-800 bg-rose-50 border border-rose-200 rounded-lg"
          >
            {error}
          </div>
        )}

        {mode !== 'forgot-password' && (
          <div className="space-y-4">
            <button
              type="button"
              disabled={isGoogleSigningIn || isSendingCode}
              onClick={handleGoogleSignIn}
              data-testid="google-signin-btn"
              className="w-full py-2.5 px-4 text-sm font-semibold text-slate-800 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg shadow-xs flex items-center justify-center gap-2.5 transition-colors disabled:opacity-60 cursor-pointer"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span>
                {isGoogleSigningIn ? t.auth.googleSigningInBtn : t.auth.googleSignInBtn}
              </span>
            </button>

            <div className="relative flex items-center justify-center">
              <span className="absolute inset-x-0 h-px bg-slate-200" aria-hidden="true" />
              <span className="relative bg-white px-3 text-[11px] font-medium text-slate-500">
                {t.auth.orDivider}
              </span>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div className="space-y-1.5">
              <label htmlFor="auth-name" className="block text-xs font-semibold text-slate-700">
                {t.auth.nameLabel}
              </label>
              <input
                id="auth-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="auth-email" className="block text-xs font-semibold text-slate-700">
              {t.auth.emailLabel}
            </label>
            <input
              id="auth-email"
              type="text"
              inputMode="email"
              autoComplete="email"
              required
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onFocus={(e) => {
                const inputEl = e.currentTarget;
                if (inputEl.value === '@gmail.com') {
                  window.requestAnimationFrame(() => {
                    inputEl.setSelectionRange(0, 0);
                  });
                }
              }}
              placeholder="exemple@gmail.com"
              className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700"
            />
          </div>

          {mode === 'register' && (
            <div className="space-y-1.5">
              <label htmlFor="auth-phone" className="block text-xs font-semibold text-slate-700">
                {t.auth.phoneLabel}
              </label>
              <input
                id="auth-phone"
                type="tel"
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0661-000-000"
                className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700 font-mono-num"
              />
            </div>
          )}

          {mode !== 'forgot-password' && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="auth-password" className="block text-xs font-semibold text-slate-700">
                  {t.auth.passwordLabel}
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    data-testid="forgot-password-link"
                    onClick={() => {
                      setError('');
                      setStatusMessage('');
                      setResetPendingEmail('');
                      onSwitchMode('forgot-password');
                    }}
                    className="text-xs font-semibold text-teal-800 hover:underline cursor-pointer"
                  >
                    {t.auth.forgotPasswordLink}
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  dir="ltr"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••"
                  className="w-full pl-3 pr-10 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-teal-700"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword
                      ? lang === 'ar'
                        ? 'إخفاء كلمة المرور'
                        : 'Masquer le mot de passe'
                      : lang === 'ar'
                      ? 'إظهار كلمة المرور'
                      : 'Afficher le mot de passe'
                  }
                  aria-pressed={showPassword}
                  data-testid="toggle-password-visibility"
                  className="absolute top-1/2 -translate-y-1/2 right-2.5 p-1 text-slate-500 hover:text-slate-800 rounded cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-slate-700">{t.auth.roleLabel}</p>
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                data-testid="auth-role-student"
                onClick={() => setRole('student')}
                className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  role === 'student'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.auth.roleStudent}
              </button>
              <button
                type="button"
                data-testid="auth-role-landlord"
                onClick={() => setRole('landlord')}
                className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  role === 'landlord'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.auth.roleLandlord}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSendingCode}
            data-testid="auth-submit-btn"
            className="auth-submit-gradient w-full py-2.5 px-4 text-sm font-semibold text-white hover:brightness-105 disabled:opacity-60 rounded-lg transition-all shadow-sm cursor-pointer"
          >
            {mode === 'login'
              ? t.auth.loginBtn
              : mode === 'forgot-password'
              ? isSendingCode
                ? t.auth.sendingCodeBtn
                : t.auth.forgotSendBtn
              : isSendingCode
              ? t.auth.sendingCodeBtn
              : t.auth.registerBtn}
          </button>
        </form>

        <div className="text-center">
          <button
            type="button"
            onClick={() => {
              setError('');
              setStatusMessage('');
              setPendingUser(null);
              setResetPendingEmail('');
              onSwitchMode(mode === 'login' ? 'register' : 'login');
            }}
            className="text-xs font-semibold text-teal-800 hover:underline cursor-pointer"
          >
            {mode === 'login'
              ? t.auth.switchToRegister
              : mode === 'forgot-password'
              ? t.auth.backToLogin
              : t.auth.switchToLogin}
          </button>
        </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
