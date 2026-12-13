import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  Check,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  MailCheck,
  Shield,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../firebase';
import { LABELS, formatBi } from '../labels';

type ModalMode = 'login' | 'setup';

interface AdminAuthModalProps {
  open: boolean;
  authUser: User | null;
  isAdmin: boolean;
  showHindi: boolean;
  onSignInWithCode: (code: string) => Promise<void>;
  onSetupCodeFirstTime: (code: string) => Promise<boolean>;
  onLinkCodeWithGoogle: (code: string) => Promise<void>;
  onUpdateCode: (newCode: string) => Promise<void>;
  onResendVerification: () => Promise<void>;
  onCheckVerification: () => Promise<boolean>;
  onSendCodeReset: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onClose: () => void;
}

function mapFirebaseAuthError(err: unknown): {
  message: string;
  needsGoogleLink?: boolean;
} {
  const msg = err instanceof Error ? err.message : String(err);

  if (msg.includes('operation-not-allowed')) {
    return {
      message:
        'Email/Password sign-in is not enabled yet in Firebase Authentication. Enable it in Firebase Console and try again.',
    };
  }
  if (msg.includes('email-already-in-use')) {
    return {
      message:
        'Your admin account already exists via Google. Click "Link Code via Google (One Time)" below to attach this code—after that you can log in with only your code.',
      needsGoogleLink: true,
    };
  }
  if (
    msg.includes('invalid-credential') ||
    msg.includes('wrong-password') ||
    msg.includes('user-not-found')
  ) {
    return {
      message:
        'Incorrect access code. If you have not set up a code yet, click "First time? Set up Admin Access Code" below.',
    };
  }
  if (msg.includes('weak-password')) {
    return {
      message: 'Please choose an access code with at least 6 characters.',
    };
  }
  if (msg.includes('too-many-requests')) {
    return {
      message: 'Too many attempts. Please wait a minute and try again.',
    };
  }
  if (msg.includes('requires-recent-login')) {
    return {
      message:
        'For security, please log out and log back in before changing your access code.',
    };
  }
  if (msg.includes('popup-closed-by-user')) {
    return {
      message: 'Google window was closed before finishing setup.',
    };
  }
  if (msg.includes('popup-blocked')) {
    return {
      message:
        'Popup was blocked by your browser. Please allow popups and try again.',
    };
  }
  return { message: msg || 'Authentication failed. Please try again.' };
}

export function AdminAuthModal({
  open,
  authUser,
  isAdmin,
  showHindi,
  onSignInWithCode,
  onSetupCodeFirstTime,
  onLinkCodeWithGoogle,
  onUpdateCode,
  onResendVerification,
  onCheckVerification,
  onSendCodeReset,
  onSignOut,
  onClose,
}: AdminAuthModalProps) {
  const [mode, setMode] = useState<ModalMode>('login');
  const [code, setCode] = useState('');
  const [confirmCode, setConfirmCode] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [showGoogleLinkOption, setShowGoogleLinkOption] = useState(false);
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setMode('login');
    setCode('');
    setConfirmCode('');
    setShowCode(false);
    setBusy(false);
    setError('');
    setInfo('');
    setShowGoogleLinkOption(false);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key === 'Tab' && modalRef.current) {
        const focusables = modalRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const isPendingVerification =
    !isAdmin &&
    authUser !== null &&
    !authUser.emailVerified &&
    authUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

  const isOtherSignedInAccount =
    !isAdmin &&
    authUser !== null &&
    !isPendingVerification &&
    authUser.email?.toLowerCase() !== BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = code.trim();
    if (trimmed.length < 6) {
      setError('Please enter your Admin Access Code (at least 6 characters).');
      return;
    }
    setBusy(true);
    setError('');
    setInfo('');
    try {
      await onSignInWithCode(trimmed);
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      setError(mapped.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSetupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = code.trim();
    if (trimmed.length < 6) {
      setError('Access code must be at least 6 characters long.');
      return;
    }
    if (trimmed !== confirmCode.trim()) {
      setError('Access codes do not match.');
      return;
    }
    setBusy(true);
    setError('');
    setInfo('');
    setShowGoogleLinkOption(false);
    try {
      const needsVerification = await onSetupCodeFirstTime(trimmed);
      if (needsVerification) {
        setInfo(
          'Verification link sent to your registered admin email. Open it once, then click "I\'ve Verified — Continue".'
        );
      }
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      setError(mapped.message);
      if (mapped.needsGoogleLink) {
        setShowGoogleLinkOption(true);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleLinkWithGoogle = async () => {
    const trimmed = code.trim();
    if (trimmed.length < 6) {
      setError('Access code must be at least 6 characters long.');
      return;
    }
    if (trimmed !== confirmCode.trim()) {
      setError('Access codes do not match.');
      return;
    }
    setBusy(true);
    setError('');
    setInfo('');
    try {
      await onLinkCodeWithGoogle(trimmed);
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      setError(mapped.message);
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateCodeSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = code.trim();
    if (trimmed.length < 6) {
      setError('New access code must be at least 6 characters long.');
      return;
    }
    if (trimmed !== confirmCode.trim()) {
      setError('Access codes do not match.');
      return;
    }
    setBusy(true);
    setError('');
    setInfo('');
    try {
      await onUpdateCode(trimmed);
      onClose();
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      setError(mapped.message);
    } finally {
      setBusy(false);
    }
  };

  const handleCheckVerificationClick = async () => {
    setBusy(true);
    setError('');
    setInfo('');
    try {
      const verified = await onCheckVerification();
      if (!verified) {
        setError(
          'Email is not verified yet. Please click the verification link sent to your registered admin email first, then try again.'
        );
      }
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      setError(mapped.message);
    } finally {
      setBusy(false);
    }
  };

  const handleResendClick = async () => {
    setBusy(true);
    setError('');
    setInfo('');
    try {
      await onResendVerification();
      setInfo(
        'Verification email resent to your registered admin email. Check your inbox or spam folder.'
      );
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      setError(mapped.message);
    } finally {
      setBusy(false);
    }
  };

  const handleForgotCodeClick = async () => {
    setBusy(true);
    setError('');
    setInfo('');
    try {
      await onSendCodeReset();
      setInfo(
        'A reset link has been sent to the registered mentor admin email. Check your inbox or spam folder to set a new access code.'
      );
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      setError(mapped.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSignOutClick = async () => {
    setBusy(true);
    setError('');
    try {
      await onSignOut();
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      setError(mapped.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-4 backdrop-blur-sm dark:bg-slate-950/70"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-auth-modal-title"
      onClick={onClose}
    >
      <div
        ref={modalRef}
        className="glass-modal animate-modal-in max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl p-5 text-left sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-600 dark:text-slate-400">
          <Shield
            className="h-4 w-4 shrink-0 text-blue-600 dark:text-sky-400"
            aria-hidden="true"
          />
          <span>{formatBi(LABELS.panel.adminPanel, showHindi)}</span>
        </div>

        <h2
          id="admin-auth-modal-title"
          className="mt-2 font-[var(--font-display)] text-2xl font-bold tracking-wide text-slate-900 dark:text-slate-50"
        >
          {isAdmin
            ? formatBi(LABELS.panel.changePassword, showHindi)
            : isPendingVerification
              ? 'One-Time Email Verification'
              : mode === 'setup'
                ? formatBi(LABELS.panel.setupCode, showHindi)
                : formatBi(LABELS.panel.adminLogin, showHindi)}
        </h2>

        {isAdmin ? (
          <form onSubmit={handleUpdateCodeSubmit} className="mt-4 space-y-4">
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Set or update your single Admin Access Code (minimum 6 characters).
              You can use this code on any device without signing in with Google.
            </p>

            <div>
              <label
                htmlFor="new-admin-code"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                New {formatBi(LABELS.panel.enterPassword, showHindi)}
              </label>
              <div className="relative mt-1.5">
                <input
                  id="new-admin-code"
                  type={showCode ? 'text' : 'password'}
                  autoFocus
                  autoComplete="new-password"
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Enter new access code (min 6 chars)"
                  className="glass-input block min-h-[44px] w-full rounded-xl pl-3.5 pr-10 py-2 text-base"
                />
                <button
                  type="button"
                  onClick={() => setShowCode((prev) => !prev)}
                  aria-label={showCode ? 'Hide code' : 'Show code'}
                  className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                >
                  {showCode ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="confirm-new-admin-code"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Confirm Access Code
              </label>
              <input
                id="confirm-new-admin-code"
                type={showCode ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmCode}
                onChange={(e) => {
                  setConfirmCode(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Re-enter access code"
                className="glass-input mt-1.5 block min-h-[44px] w-full rounded-xl px-3.5 py-2 text-base"
              />
            </div>

            {error && (
              <p className="text-sm font-medium text-red-600 dark:text-red-400" role="alert">
                {error}
              </p>
            )}

            <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-start">
              <button
                type="submit"
                disabled={busy}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-all duration-150 hover:bg-blue-700 active:scale-[0.98] disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950 dark:shadow-sky-500/20 dark:hover:bg-sky-400 whitespace-nowrap shrink-0"
              >
                <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{busy ? 'Saving...' : 'Update Access Code'}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="glass-button-secondary min-h-[44px] rounded-xl px-4 py-2.5 text-sm font-medium whitespace-nowrap shrink-0"
              >
                {LABELS.actions.cancel.en}
              </button>
            </div>
          </form>
        ) : isPendingVerification ? (
          <div className="mt-3 space-y-4">
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Your Admin Access Code is saved. Click the one-time verification
              link sent to{' '}
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {BOOTSTRAPPED_ADMIN_EMAIL}
              </span>
              , then click continue below. After this, you will only ever need
              your access code.
            </p>

            {info && (
              <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
                {info}
              </p>
            )}
            {error && (
              <p className="text-sm font-medium text-red-600 dark:text-red-400" role="alert">
                {error}
              </p>
            )}

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={handleCheckVerificationClick}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-all duration-150 hover:bg-blue-700 active:scale-[0.98] disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950 dark:shadow-sky-500/20 dark:hover:bg-sky-400 whitespace-nowrap"
              >
                <MailCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {busy ? 'Checking...' : "I've Verified — Continue"}
                </span>
              </button>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleResendClick}
                  className="glass-button-secondary min-h-[40px] flex-1 rounded-xl px-3.5 py-2 text-sm font-medium disabled:opacity-60 whitespace-nowrap"
                >
                  Resend Email
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSignOutClick}
                  className="glass-button-secondary inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 disabled:opacity-60 dark:text-slate-300 dark:hover:text-slate-50 whitespace-nowrap"
                >
                  <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Back</span>
                </button>
              </div>
            </div>
          </div>
        ) : isOtherSignedInAccount ? (
          <div className="mt-3 space-y-4">
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              This browser is currently signed in as{' '}
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {authUser?.email}
              </span>
              , which does not have Admin access. Sign out first to log in with
              your Admin Access Code.
            </p>
            {error && (
              <p className="text-sm font-medium text-red-600 dark:text-red-400" role="alert">
                {error}
              </p>
            )}
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-start">
              <button
                type="button"
                disabled={busy}
                onClick={handleSignOutClick}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-all duration-150 hover:bg-blue-700 active:scale-[0.98] disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950 dark:shadow-sky-500/20 dark:hover:bg-sky-400 whitespace-nowrap shrink-0"
              >
                <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Sign Out & Use Access Code</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="glass-button-secondary min-h-[44px] rounded-xl px-4 py-2.5 text-sm font-medium whitespace-nowrap shrink-0"
              >
                {LABELS.actions.cancel.en}
              </button>
            </div>
          </div>
        ) : mode === 'setup' ? (
          <form onSubmit={handleSetupSubmit} className="mt-4 space-y-4">
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Choose one secret access code (at least 6 characters) to unlock
              Admin Panel on any device without needing a Google sign-in each
              time.
            </p>

            <div>
              <label
                htmlFor="setup-admin-code"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                {formatBi(LABELS.panel.enterPassword, showHindi)}
              </label>
              <div className="relative mt-1.5">
                <input
                  id="setup-admin-code"
                  type={showCode ? 'text' : 'password'}
                  autoFocus
                  autoComplete="new-password"
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Create access code (min 6 chars)"
                  className="glass-input block min-h-[44px] w-full rounded-xl pl-3.5 pr-10 py-2 text-base"
                />
                <button
                  type="button"
                  onClick={() => setShowCode((prev) => !prev)}
                  aria-label={showCode ? 'Hide code' : 'Show code'}
                  className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                >
                  {showCode ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="setup-admin-code-confirm"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Confirm Access Code
              </label>
              <input
                id="setup-admin-code-confirm"
                type={showCode ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmCode}
                onChange={(e) => {
                  setConfirmCode(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Re-enter access code"
                className="glass-input mt-1.5 block min-h-[44px] w-full rounded-xl px-3.5 py-2 text-base"
              />
            </div>

            {info && (
              <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
                {info}
              </p>
            )}
            {error && (
              <p className="text-sm font-medium text-red-600 dark:text-red-400" role="alert">
                {error}
              </p>
            )}

            <div className="flex flex-col gap-2.5 pt-1">
              {showGoogleLinkOption ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleLinkWithGoogle}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-all duration-150 hover:bg-blue-700 active:scale-[0.98] disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950 dark:shadow-sky-500/20 dark:hover:bg-sky-400 whitespace-nowrap"
                >
                  <KeyRound className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {busy
                      ? 'Linking...'
                      : 'Link Code via Google (One Time)'}
                  </span>
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-all duration-150 hover:bg-blue-700 active:scale-[0.98] disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950 dark:shadow-sky-500/20 dark:hover:bg-sky-400 whitespace-nowrap"
                >
                  <KeyRound className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {busy ? 'Setting up...' : 'Save Admin Access Code'}
                  </span>
                </button>
              )}

              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                    setInfo('');
                    setShowGoogleLinkOption(false);
                  }}
                  className="text-sm font-medium text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                >
                  Back to Code Login
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="text-sm font-medium text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                >
                  {LABELS.actions.cancel.en}
                </button>
              </div>
            </div>
          </form>
        ) : (
          <form onSubmit={handleLoginSubmit} className="mt-4 space-y-4">
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Enter your Admin Access Code to edit teams, manage tasks, and mark
              completions. You will stay logged in until you click Log Out.
            </p>

            <div>
              <label
                htmlFor="admin-access-code"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                {formatBi(LABELS.panel.enterPassword, showHindi)}
              </label>
              <div className="relative mt-1.5">
                <input
                  id="admin-access-code"
                  type={showCode ? 'text' : 'password'}
                  autoFocus
                  autoComplete="current-password"
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Enter your access code"
                  className="glass-input block min-h-[44px] w-full rounded-xl pl-3.5 pr-10 py-2 text-base"
                />
                <button
                  type="button"
                  onClick={() => setShowCode((prev) => !prev)}
                  aria-label={showCode ? 'Hide code' : 'Show code'}
                  className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                >
                  {showCode ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {info && (
              <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
                {info}
              </p>
            )}
            {error && (
              <p className="text-sm font-medium text-red-600 dark:text-red-400" role="alert">
                {error}
              </p>
            )}

            <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-start">
              <button
                type="submit"
                disabled={busy}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-all duration-150 hover:bg-blue-700 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950 dark:shadow-sky-500/20 dark:hover:bg-sky-400 dark:focus-visible:outline-sky-400 whitespace-nowrap shrink-0"
              >
                <KeyRound className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{busy ? 'Checking...' : LABELS.panel.login.en}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="glass-button-secondary min-h-[44px] rounded-xl px-4 py-2.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-sky-400 whitespace-nowrap shrink-0"
              >
                {LABELS.actions.cancel.en}
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-3 dark:border-white/10">
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setMode('setup');
                  setCode('');
                  setConfirmCode('');
                  setError('');
                  setInfo('');
                  setShowGoogleLinkOption(false);
                }}
                className="text-sm font-medium text-slate-600 transition-colors hover:text-blue-700 disabled:opacity-50 dark:text-slate-400 dark:hover:text-sky-300"
              >
                First time? Set up code
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleForgotCodeClick}
                className="text-sm font-medium text-blue-700 transition-colors hover:underline disabled:opacity-50 dark:text-sky-300"
              >
                Forgot access code?
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
