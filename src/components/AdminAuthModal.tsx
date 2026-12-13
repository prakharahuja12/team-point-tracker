import { FormEvent, useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { LABELS, formatBi } from '../labels';
import { DEFAULT_ADMIN_PASSWORD } from '../storage';

interface AdminAuthModalProps {
  open: boolean;
  mode: 'login' | 'change';
  currentPassword: string;
  showHindi: boolean;
  onLoginSuccess: () => void;
  onChangePassword: (newPassword: string) => void;
  onClose: () => void;
}

export function AdminAuthModal({
  open,
  mode,
  currentPassword,
  showHindi,
  onLoginSuccess,
  onChangePassword,
  onClose,
}: AdminAuthModalProps) {
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setPasswordInput('');
    setConfirmPasswordInput('');
    setShowPassword(false);
    setError('');
    inputRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, mode, onClose]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = passwordInput.trim();

    if (mode === 'login') {
      if (cleaned !== currentPassword) {
        setError('Incorrect password. Please try again.');
        return;
      }
      onLoginSuccess();
      return;
    }

    if (cleaned.length < 4) {
      setError('Password must be at least 4 characters.');
      return;
    }
    if (cleaned !== confirmPasswordInput.trim()) {
      setError('Passwords do not match.');
      return;
    }
    onChangePassword(cleaned);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1426]/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-auth-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-[8px] border border-[#1F2D4A] bg-[#111C33] p-6 text-left"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#8A97B2]">
          <Lock className="h-4 w-4 shrink-0 text-[#C6F432]" aria-hidden="true" />
          <span>{formatBi(LABELS.panel.adminPanel, showHindi)}</span>
        </div>

        <h2
          id="admin-auth-modal-title"
          className="mt-2 font-[var(--font-display)] text-2xl font-bold tracking-wide text-[#F2F5FA]"
        >
          {mode === 'login'
            ? formatBi(LABELS.panel.adminLogin, showHindi)
            : formatBi(LABELS.panel.changePassword, showHindi)}
        </h2>

        <p className="mt-1.5 text-sm text-[#8A97B2]">
          {mode === 'login'
            ? currentPassword === DEFAULT_ADMIN_PASSWORD
              ? `Enter the admin password to log in and stay signed in for editing tasks and marking completions. Default password: ${DEFAULT_ADMIN_PASSWORD}`
              : 'Enter the admin password to unlock task editing and completion tracking.'
            : 'Set a new password (at least 4 characters) for Admin Panel login on this browser.'}
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="admin-password-input"
              className="block text-sm font-medium text-[#8A97B2]"
            >
              {mode === 'login'
                ? formatBi(LABELS.panel.enterPassword, showHindi)
                : 'New Password'}
            </label>
            <div className="relative mt-1.5">
              <input
                ref={inputRef}
                id="admin-password-input"
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={passwordInput}
                onChange={(e) => {
                  setPasswordInput(e.target.value);
                  if (error) setError('');
                }}
                placeholder={mode === 'login' ? 'Enter password' : 'At least 4 characters'}
                className="block min-h-[44px] w-full rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] pl-3.5 pr-11 py-2 text-base text-[#F2F5FA] placeholder:text-[#8A97B2]/50 focus:border-[#C6F432] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-[8px] text-[#8A97B2] hover:text-[#F2F5FA]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {mode === 'change' && (
            <div>
              <label
                htmlFor="admin-password-confirm"
                className="block text-sm font-medium text-[#8A97B2]"
              >
                Confirm New Password
              </label>
              <input
                id="admin-password-confirm"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPasswordInput}
                onChange={(e) => {
                  setConfirmPasswordInput(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Re-enter new password"
                className="mt-1.5 block min-h-[44px] w-full rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] px-3.5 py-2 text-base text-[#F2F5FA] placeholder:text-[#8A97B2]/50 focus:border-[#C6F432] focus:outline-none"
              />
            </div>
          )}

          {error && (
            <p className="text-sm text-[#F87171]" role="alert">
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-start">
            <button
              type="submit"
              className="min-h-[44px] rounded-[8px] bg-[#C6F432] px-5 py-2.5 text-sm font-semibold text-[#0B1426] hover:bg-[#B6E424] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6F432] whitespace-nowrap shrink-0"
            >
              {mode === 'login'
                ? LABELS.panel.login.en
                : LABELS.actions.save.en}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] px-4 py-2.5 text-sm font-medium text-[#F2F5FA] hover:border-[#8A97B2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6F432] whitespace-nowrap shrink-0"
            >
              {LABELS.actions.cancel.en}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
