import { type ConfirmationResult } from 'firebase/auth';
import {
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  clearRecaptchaVerifier,
  confirmPhoneOtp,
  formatAuthError,
  normalizePhoneNumber,
  sendPhoneOtp,
} from '../services/teachgramDb';
import { BLUEPRINT_LIMITS } from '../types/teachgram';

interface AuthModalProps {
  isOpen: boolean;
  defaultMode?: 'signin' | 'register';
  googleLoading?: boolean;
  onClose: () => void;
  onGoogleSignIn: () => Promise<void>;
  onGoogleRedirectSignIn?: () => Promise<void>;
  onEmailSignIn: (email: string, password: string) => Promise<void>;
  onEmailRegister: (
    email: string,
    password: string,
    displayName: string,
    phone: string
  ) => Promise<void>;
  onPhoneSuccess: (message: string) => void;
}

type AuthMethod = 'email' | 'phone';

export function AuthModal({
  isOpen,
  defaultMode = 'register',
  googleLoading = false,
  onClose,
  onGoogleSignIn,
  onGoogleRedirectSignIn,
  onEmailSignIn,
  onEmailRegister,
  onPhoneSuccess,
}: AuthModalProps) {
  const [mode, setMode] = useState<'signin' | 'register'>(defaultMode);
  const [method, setMethod] = useState<AuthMethod>('email');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [otpConfirmation, setOtpConfirmation] =
    useState<ConfirmationResult | null>(null);
  const [otpCode, setOtpCode] = useState('');

  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const recaptchaRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setMode(defaultMode);
      setErrorMsg(null);
      setInfoMsg(null);
      setOtpConfirmation(null);
      setOtpCode('');
    } else {
      clearRecaptchaVerifier();
    }
  }, [isOpen, defaultMode]);

  useEffect(() => {
    return () => {
      clearRecaptchaVerifier();
    };
  }, []);

  if (!isOpen) return null;

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !email.trim() || !password) return;
    setBusy(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      if (mode === 'register') {
        if (password.length < 6) {
          setErrorMsg('Password must be at least 6 characters long.');
          return;
        }
        await onEmailRegister(
          email.trim(),
          password,
          fullName.trim(),
          phone.trim()
        );
        setPassword('');
        onClose();
      } else {
        await onEmailSignIn(email.trim(), password);
        setPassword('');
        onClose();
      }
    } catch (err) {
      const formatted = formatAuthError(err);
      if (!formatted.silent) setErrorMsg(formatted.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSendSms = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !phone.trim() || !recaptchaRef.current) return;
    setBusy(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      const normalized = normalizePhoneNumber(phone);
      const confirmation = await sendPhoneOtp(normalized, recaptchaRef.current);
      setOtpConfirmation(confirmation);
      setInfoMsg(`Verification code sent to ${normalized}. Enter the 6-digit SMS code below.`);
    } catch (err) {
      const formatted = formatAuthError(err);
      if (!formatted.silent) setErrorMsg(formatted.message);
    } finally {
      setBusy(false);
    }
  };

  const handleVerifySms = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !otpConfirmation || otpCode.trim().length < 4) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const signedInUser = await confirmPhoneOtp(
        otpConfirmation,
        otpCode.trim(),
        mode === 'register' ? fullName.trim() : undefined
      );
      onPhoneSuccess(
        `Signed in as ${signedInUser.displayName || signedInUser.phoneNumber || 'Member'}.`
      );
      setOtpConfirmation(null);
      setOtpCode('');
      onClose();
    } catch (err) {
      const formatted = formatAuthError(err);
      if (!formatted.silent) setErrorMsg(formatted.message);
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleClick = async () => {
    setErrorMsg(null);
    try {
      await onGoogleSignIn();
      onClose();
    } catch (err) {
      const formatted = formatAuthError(err);
      if (!formatted.silent) setErrorMsg(formatted.message);
    }
  };

  const handleGoogleRedirectClick = async () => {
    if (!onGoogleRedirectSignIn) return;
    setErrorMsg(null);
    try {
      await onGoogleRedirectSignIn();
    } catch (err) {
      const formatted = formatAuthError(err);
      if (!formatted.silent) setErrorMsg(formatted.message);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'register' ? 'Create TeachGram Account' : 'Sign in to TeachGram'}
      className="fixed inset-0 z-50 bg-neutral-950/65 flex items-center justify-center p-4"
    >
      <div className="bg-white w-full max-w-md max-h-[92vh] rounded-xl border border-neutral-200 overflow-hidden shadow-xl flex flex-col">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-neutral-200 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold tracking-tight text-neutral-900">
              {mode === 'register' ? 'Create TeachGram account' : 'Sign in to TeachGram'}
            </h2>
            <p className="text-[11px] text-neutral-500">
              Use Email &amp; Password, Phone SMS, or Google
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign-in dialog"
            className="p-1 text-neutral-500 hover:text-neutral-900 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={handleGoogleClick}
              disabled={busy || googleLoading}
              className="w-full py-2.5 text-xs font-semibold bg-neutral-900 hover:bg-neutral-800 text-white rounded-lg disabled:opacity-50 cursor-pointer"
            >
              {googleLoading ? 'Opening Google...' : 'Continue with Google'}
            </button>
            {onGoogleRedirectSignIn && (
              <button
                type="button"
                onClick={handleGoogleRedirectClick}
                disabled={busy || googleLoading}
                className="w-full py-1 text-[11px] font-medium text-neutral-500 hover:text-neutral-900 disabled:opacity-50 cursor-pointer"
              >
                Popup blocked? Sign in with Google redirect
              </button>
            )}
          </div>

          {/* Divider */}
          <div className="flex items-center gap-3 text-[11px] font-semibold text-neutral-400">
            <div className="flex-1 h-px bg-neutral-200" />
            <span>OR</span>
            <div className="flex-1 h-px bg-neutral-200" />
          </div>

          {/* Method Tabs: Email vs Phone */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-neutral-100">
            <button
              type="button"
              onClick={() => {
                setMethod('email');
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className={`flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                method === 'email'
                  ? 'bg-white text-neutral-900 shadow-xs'
                  : 'text-neutral-500 hover:text-neutral-900'
              }`}
            >
              <Mail className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Email &amp; Password</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMethod('phone');
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className={`flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                method === 'phone'
                  ? 'bg-white text-neutral-900 shadow-xs'
                  : 'text-neutral-500 hover:text-neutral-900'
              }`}
            >
              <Phone className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Phone (SMS)</span>
            </button>
          </div>

          {method === 'email' ? (
            <form onSubmit={handleEmailSubmit} className="space-y-3">
              {mode === 'register' && (
                <div>
                  <label
                    htmlFor="auth-fullname"
                    className="block text-[11px] font-medium text-neutral-700 mb-1"
                  >
                    Full name
                  </label>
                  <div className="relative">
                    <UserIcon
                      className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      id="auth-fullname"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g., Bernard Irakarama"
                      maxLength={BLUEPRINT_LIMITS.displayNameMax}
                      required
                      className="w-full pl-9 pr-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-500"
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-[11px] font-medium text-neutral-700 mb-1"
                >
                  Email address
                </label>
                <div className="relative">
                  <Mail
                    className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    required
                    className="w-full pl-9 pr-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-500"
                  />
                </div>
              </div>

              {mode === 'register' && (
                <div>
                  <label
                    htmlFor="auth-email-phone"
                    className="block text-[11px] font-medium text-neutral-700 mb-1"
                  >
                    Phone number <span className="text-neutral-400">(optional, private)</span>
                  </label>
                  <div className="relative">
                    <Phone
                      className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      id="auth-email-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0795500613 or +250795500613"
                      maxLength={BLUEPRINT_LIMITS.payerPhoneMax}
                      className="w-full pl-9 pr-3 py-2 text-xs font-mono bg-neutral-50 border border-neutral-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-500"
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-[11px] font-medium text-neutral-700 mb-1"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock
                    className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'register' ? 'At least 6 characters' : 'Enter your password'}
                    autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                    minLength={6}
                    required
                    className="w-full pl-9 pr-9 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="p-1 text-neutral-400 hover:text-neutral-700 absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-3.5 h-3.5" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={busy || googleLoading}
                className="w-full py-2.5 text-xs font-semibold bg-blue-500 hover:bg-blue-600 text-white rounded-lg disabled:opacity-50 cursor-pointer"
              >
                {busy
                  ? mode === 'register'
                    ? 'Creating account...'
                    : 'Signing in...'
                  : mode === 'register'
                  ? 'Create account with Email'
                  : 'Sign in with Email'}
              </button>
            </form>
          ) : !otpConfirmation ? (
            <form onSubmit={handleSendSms} className="space-y-3">
              {mode === 'register' && (
                <div>
                  <label
                    htmlFor="auth-phone-fullname"
                    className="block text-[11px] font-medium text-neutral-700 mb-1"
                  >
                    Full name
                  </label>
                  <div className="relative">
                    <UserIcon
                      className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      id="auth-phone-fullname"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g., Bernard Irakarama"
                      maxLength={BLUEPRINT_LIMITS.displayNameMax}
                      required
                      className="w-full pl-9 pr-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-500"
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-phone"
                  className="block text-[11px] font-medium text-neutral-700 mb-1"
                >
                  Mobile phone number
                </label>
                <div className="relative">
                  <Phone
                    className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0795500613 or +250795500613"
                    maxLength={BLUEPRINT_LIMITS.payerPhoneMax}
                    required
                    className="w-full pl-9 pr-3 py-2 text-xs font-mono bg-neutral-50 border border-neutral-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-500"
                  />
                </div>
                <p className="text-[11px] text-neutral-500 mt-1">
                  We&apos;ll send a 6-digit SMS code to verify your number (no password needed). Local Rwanda numbers like <span className="font-mono">079...</span> auto-format to <span className="font-mono">+250...</span>.
                </p>
              </div>

              <button
                type="submit"
                disabled={busy || googleLoading}
                className="w-full py-2.5 text-xs font-semibold bg-blue-500 hover:bg-blue-600 text-white rounded-lg disabled:opacity-50 cursor-pointer"
              >
                {busy ? 'Sending SMS code...' : 'Send Verification Code'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifySms} className="space-y-3">
              <div>
                <label
                  htmlFor="auth-otp"
                  className="block text-[11px] font-medium text-neutral-700 mb-1"
                >
                  6-digit SMS verification code
                </label>
                <input
                  id="auth-otp"
                  type="text"
                  inputMode="numeric"
                  value={otpCode}
                  onChange={(e) =>
                    setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 8))
                  }
                  placeholder="123456"
                  required
                  className="w-full px-3 py-2.5 text-center text-base font-mono tracking-widest bg-neutral-50 border border-neutral-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-500"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 text-xs font-semibold bg-blue-500 hover:bg-blue-600 text-white rounded-lg disabled:opacity-50 cursor-pointer"
              >
                {busy ? 'Verifying...' : 'Verify & Continue'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setOtpConfirmation(null);
                  setOtpCode('');
                  setInfoMsg(null);
                  clearRecaptchaVerifier();
                }}
                className="w-full py-1.5 text-xs font-medium text-neutral-600 hover:text-neutral-900 cursor-pointer"
              >
                Use a different phone number
              </button>
            </form>
          )}

          {/* Hidden container for Firebase invisible reCAPTCHA */}
          <div ref={recaptchaRef} />

          {infoMsg && (
            <div className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
              {infoMsg}
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2 font-medium leading-relaxed"
            >
              {errorMsg}
            </div>
          )}

          {/* Toggle Sign in / Create account */}
          <div className="pt-2 border-t border-neutral-100 text-center text-xs text-neutral-600">
            {mode === 'register' ? (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setErrorMsg(null);
                    setInfoMsg(null);
                  }}
                  className="font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                >
                  Sign in
                </button>
              </>
            ) : (
              <>
                New to TeachGram?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setErrorMsg(null);
                    setInfoMsg(null);
                  }}
                  className="font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                >
                  Create account
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
