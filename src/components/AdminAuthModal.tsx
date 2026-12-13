import { useEffect, useState } from 'react';
import { LogOut, Shield } from 'lucide-react';
import { User } from 'firebase/auth';
import { LABELS, formatBi } from '../labels';

interface AdminAuthModalProps {
  open: boolean;
  authUser: User | null;
  isAdmin: boolean;
  showHindi: boolean;
  onGoogleSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onClose: () => void;
}

export function AdminAuthModal({
  open,
  authUser,
  isAdmin,
  showHindi,
  onGoogleSignIn,
  onSignOut,
  onClose,
}: AdminAuthModalProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setBusy(false);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSignInClick = async () => {
    setBusy(true);
    setError('');
    try {
      await onGoogleSignIn();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Google Sign-In failed.';
      if (msg.includes('popup-closed-by-user')) {
        setError('Sign-in window was closed before completing login.');
      } else if (msg.includes('popup-blocked')) {
        setError('Sign-in popup was blocked by your browser. Please allow popups and try again.');
      } else {
        setError(msg);
      }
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
      setError(err instanceof Error ? err.message : 'Could not sign out.');
    } finally {
      setBusy(false);
    }
  };

  const isSignedInNonAdmin = authUser !== null && !isAdmin;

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
          <Shield className="h-4 w-4 shrink-0 text-[#C6F432]" aria-hidden="true" />
          <span>{formatBi(LABELS.panel.adminPanel, showHindi)}</span>
        </div>

        <h2
          id="admin-auth-modal-title"
          className="mt-2 font-[var(--font-display)] text-2xl font-bold tracking-wide text-[#F2F5FA]"
        >
          {formatBi(LABELS.panel.adminLogin, showHindi)}
        </h2>

        {isSignedInNonAdmin ? (
          <div className="mt-3 space-y-4">
            <p className="text-sm leading-relaxed text-[#8A97B2]">
              You are currently signed in as{' '}
              <span className="font-semibold text-[#F2F5FA]">
                {authUser.email}
              </span>
              , which does not have Admin Panel access. You can view live
              standings in the read-only User Panel or sign out to switch to the
              mentor admin account.
            </p>
            {error && (
              <p className="text-sm text-[#F87171]" role="alert">
                {error}
              </p>
            )}
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-start">
              <button
                type="button"
                disabled={busy}
                onClick={handleSignOutClick}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[8px] bg-[#C6F432] px-5 py-2.5 text-sm font-semibold text-[#0B1426] hover:bg-[#B6E424] disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Sign Out & Switch Account</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] px-4 py-2.5 text-sm font-medium text-[#F2F5FA] hover:border-[#8A97B2] whitespace-nowrap shrink-0"
              >
                {LABELS.actions.cancel.en}
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-3 space-y-5">
            <p className="text-sm leading-relaxed text-[#8A97B2]">
              Sign in with your verified mentor Google account to edit teams,
              manage tasks, mark completions, and sync updates live across all
              devices. You will stay logged in until you click Log Out.
            </p>

            {error && (
              <p className="text-sm text-[#F87171]" role="alert">
                {error}
              </p>
            )}

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-start">
              <button
                type="button"
                disabled={busy}
                onClick={handleSignInClick}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[8px] bg-[#C6F432] px-5 py-2.5 text-sm font-semibold text-[#0B1426] hover:bg-[#B6E424] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6F432] disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <Shield className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{busy ? 'Signing in...' : 'Sign in with Google'}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] px-4 py-2.5 text-sm font-medium text-[#F2F5FA] hover:border-[#8A97B2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6F432] whitespace-nowrap shrink-0"
              >
                {LABELS.actions.cancel.en}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
