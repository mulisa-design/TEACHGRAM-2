import { type User } from 'firebase/auth';
import { LogIn } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  finishGoogleRedirectSignIn,
  getReadableAuthError,
  signInWithGoogleSmart,
} from '../firebase';

interface GoogleAuthButtonProps {
  label?: string;
  onSuccess?: (user: User) => void;
}

export function GoogleAuthButton({
  label = 'Sign in to Message',
  onSuccess,
}: GoogleAuthButtonProps) {
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    finishGoogleRedirectSignIn()
      .then((user) => {
        if (active && user) onSuccess?.(user);
      })
      .catch((err) => {
        if (active) setError(getReadableAuthError(err));
      });
    return () => {
      active = false;
    };
  }, [onSuccess]);

  async function handleRetryGoogle() {
    setError('');
    setLoading(true);
    try {
      const user = await signInWithGoogleSmart();
      if (user) onSuccess?.(user);
    } catch (err) {
      const code = (err as { code?: string } | null)?.code;
      console.error('Google sign-in error:', code, err);
      setError(getReadableAuthError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2.5">
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
        >
          <span className="font-medium leading-relaxed">{error}</span>
          <button
            type="button"
            onClick={handleRetryGoogle}
            disabled={loading}
            className="rounded-md bg-red-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-red-700 disabled:opacity-50 cursor-pointer"
          >
            Retry Google
          </button>
        </div>
      )}
      <button
        type="button"
        onClick={handleRetryGoogle}
        disabled={loading}
        className="inline-flex items-center gap-1.5 rounded-lg bg-blue-500 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-600 disabled:opacity-50 cursor-pointer"
      >
        <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{loading ? 'Signing in...' : label}</span>
      </button>
    </div>
  );
}

export default GoogleAuthButton;
