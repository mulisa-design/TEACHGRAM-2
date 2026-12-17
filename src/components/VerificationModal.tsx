import {
  BadgeCheck,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Hash,
  Phone,
  X,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import {
  BLUEPRINT_LIMITS,
  VERIFICATION_PAYMENT,
  type VerificationPaymentMethod,
  type VerificationRequestItem,
  type VerificationSubmissionDraft,
} from '../types/teachgram';

interface VerificationModalProps {
  isOpen: boolean;
  isSignedIn: boolean;
  isVerifiedAccount: boolean;
  currentRequest: VerificationRequestItem | null;
  onClose: () => void;
  onRequestSignIn: () => void;
  onSubmitPayment: (
    draft: VerificationSubmissionDraft,
    isResubmit: boolean
  ) => Promise<void>;
}

export function VerificationModal({
  isOpen,
  isSignedIn,
  isVerifiedAccount,
  currentRequest,
  onClose,
  onRequestSignIn,
  onSubmitPayment,
}: VerificationModalProps) {
  const [paymentMethod, setPaymentMethod] = useState<VerificationPaymentMethod>(
    currentRequest?.paymentMethod || 'momo_phone'
  );
  const [payerPhone, setPayerPhone] = useState(
    currentRequest?.payerPhone || ''
  );
  const [transactionRef, setTransactionRef] = useState(
    currentRequest?.transactionRef || ''
  );
  const [copiedTarget, setCopiedTarget] = useState<'phone' | 'code' | null>(
    null
  );
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const copyValue = (text: string, which: 'phone' | 'code') => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedTarget(which);
    window.setTimeout(() => {
      setCopiedTarget((prev) => (prev === which ? null : prev));
    }, 1800);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payerPhone.trim() || !transactionRef.trim() || submitting) return;
    setSubmitting(true);
    try {
      await onSubmitPayment(
        {
          paymentMethod,
          payerPhone: payerPhone.trim(),
          transactionRef: transactionRef.trim(),
        },
        currentRequest?.status === 'rejected'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const isPending = currentRequest?.status === 'pending';
  const isRejected = currentRequest?.status === 'rejected';
  const isApproved = isVerifiedAccount || currentRequest?.status === 'approved';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="TeachGram Account Verification"
      className="fixed inset-0 z-50 bg-neutral-950/65 flex items-center justify-center p-4"
    >
      <div className="bg-white w-full max-w-lg max-h-[92vh] rounded-xl border border-neutral-200 overflow-hidden shadow-xl flex flex-col">
        <div className="px-5 py-3.5 border-b border-neutral-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BadgeCheck className="w-5 h-5 fill-blue-500 text-white" />
            <h2 className="font-display text-base font-semibold text-neutral-900">
              Account Verification (2,500 FRW)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close verification dialog"
            className="p-1 text-neutral-500 hover:text-neutral-900 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {!isSignedIn ? (
            <div className="py-6 text-center space-y-3">
              <p className="text-sm text-neutral-600">
                Sign in to your TeachGram account to pay the 2,500 FRW
                verification fee and submit your Mobile Money confirmation.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRequestSignIn();
                }}
                className="px-4 py-2 text-xs font-semibold bg-blue-500 text-white rounded-lg hover:bg-blue-600 cursor-pointer"
              >
                Sign in to Get Verified
              </button>
            </div>
          ) : isApproved ? (
            <div className="border border-emerald-200 bg-emerald-50 rounded-xl p-5 space-y-2 text-center">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
              <div className="text-sm font-semibold text-neutral-900">
                Your TeachGram account is verified!
              </div>
              <p className="text-xs text-neutral-600">
                Your blue Verified Badge appears next to your name across
                lessons, stories, friend lists, profiles, and direct messages.
              </p>
            </div>
          ) : (
            <>
              {/* Payment Instructions Box */}
              <div className="border border-neutral-200 rounded-xl p-4 bg-neutral-50 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-neutral-900">
                    Step 1 — Pay Verification Fee
                  </span>
                  <span className="font-mono text-sm font-bold text-blue-600 tabular-nums">
                    2,500 FRW
                  </span>
                </div>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  To get the verified badge on your profile, send{' '}
                  <strong className="text-neutral-900">2,500 FRW</strong> using
                  either the Mobile Money number or pay code below, then submit
                  your payment reference for admin confirmation.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="bg-white border border-neutral-200 rounded-lg p-3 space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-neutral-500">
                      <span className="inline-flex items-center gap-1 font-medium">
                        <Phone className="w-3 h-3" />
                        <span>MoMo Number</span>
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          copyValue(VERIFICATION_PAYMENT.momoPhone, 'phone')
                        }
                        className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 font-semibold cursor-pointer"
                      >
                        {copiedTarget === 'phone' ? (
                          <Check className="w-3 h-3" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>
                          {copiedTarget === 'phone' ? 'Copied' : 'Copy'}
                        </span>
                      </button>
                    </div>
                    <div className="font-mono text-base font-semibold text-neutral-900 tabular-nums">
                      {VERIFICATION_PAYMENT.momoPhone}
                    </div>
                    <div className="font-mono text-[11px] text-neutral-400">
                      *182*1*1*0795500613*2500#
                    </div>
                  </div>

                  <div className="bg-white border border-neutral-200 rounded-lg p-3 space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-neutral-500">
                      <span className="inline-flex items-center gap-1 font-medium">
                        <Hash className="w-3 h-3" />
                        <span>MoMo Pay Code</span>
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          copyValue(VERIFICATION_PAYMENT.momoCode, 'code')
                        }
                        className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 font-semibold cursor-pointer"
                      >
                        {copiedTarget === 'code' ? (
                          <Check className="w-3 h-3" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>
                          {copiedTarget === 'code' ? 'Copied' : 'Copy'}
                        </span>
                      </button>
                    </div>
                    <div className="font-mono text-base font-semibold text-neutral-900 tabular-nums">
                      {VERIFICATION_PAYMENT.momoCode}
                    </div>
                    <div className="font-mono text-[11px] text-neutral-400">
                      *182*8*1*1654972*2500#
                    </div>
                  </div>
                </div>
              </div>

              {/* Current Status Notice */}
              {isPending && currentRequest && (
                <div className="border border-amber-200 bg-amber-50 rounded-xl p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-amber-800">
                    <Clock className="w-4 h-4 shrink-0" />
                    <span>Payment Submitted — Pending Admin Approval</span>
                  </div>
                  <p className="text-xs text-amber-900/80">
                    Submitted <span className="font-mono">2,500 FRW</span> to{' '}
                    <span className="font-mono font-semibold">
                      {currentRequest.payToTarget}
                    </span>{' '}
                    from{' '}
                    <span className="font-mono">
                      {currentRequest.payerPhone}
                    </span>{' '}
                    (Ref:{' '}
                    <span className="font-mono font-semibold">
                      {currentRequest.transactionRef}
                    </span>
                    ). An administrator will activate your Verified Badge
                    shortly.
                  </p>
                </div>
              )}

              {isRejected && currentRequest && (
                <div className="border border-rose-200 bg-rose-50 rounded-xl p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-rose-800">
                    <XCircle className="w-4 h-4 shrink-0" />
                    <span>Previous Payment Proof Needs Attention</span>
                  </div>
                  <p className="text-xs text-rose-900/80">
                    {currentRequest.adminNote ||
                      'Please verify your 2,500 FRW payment reference and resubmit below.'}
                  </p>
                </div>
              )}

              {/* Submission Form (shown if no request yet or if rejected) */}
              {(!currentRequest || isRejected) && (
                <form onSubmit={handleSubmit} className="space-y-3.5">
                  <div className="text-xs font-semibold text-neutral-900">
                    Step 2 — Confirm Your 2,500 FRW Payment
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('momo_phone')}
                      className={`p-2.5 text-xs font-semibold rounded-lg border text-left cursor-pointer ${
                        paymentMethod === 'momo_phone'
                          ? 'border-blue-500 bg-blue-50 text-blue-700'
                          : 'border-neutral-200 bg-white text-neutral-700'
                      }`}
                    >
                      Paid to Number {VERIFICATION_PAYMENT.momoPhone}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('momo_code')}
                      className={`p-2.5 text-xs font-semibold rounded-lg border text-left cursor-pointer ${
                        paymentMethod === 'momo_code'
                          ? 'border-blue-500 bg-blue-50 text-blue-700'
                          : 'border-neutral-200 bg-white text-neutral-700'
                      }`}
                    >
                      Paid to Code {VERIFICATION_PAYMENT.momoCode}
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Your MoMo Phone Number
                    </label>
                    <input
                      type="tel"
                      value={payerPhone}
                      onChange={(e) => setPayerPhone(e.target.value)}
                      placeholder="078XXXXXXX or 079XXXXXXX"
                      minLength={6}
                      maxLength={BLUEPRINT_LIMITS.payerPhoneMax}
                      required
                      className="w-full px-3 py-2 text-xs font-mono border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Payment Transaction ID / SMS Reference
                    </label>
                    <input
                      type="text"
                      value={transactionRef}
                      onChange={(e) => setTransactionRef(e.target.value)}
                      placeholder="e.g., TXN8492014 or SMS confirmation ref"
                      minLength={3}
                      maxLength={BLUEPRINT_LIMITS.transactionRefMax}
                      required
                      className="w-full px-3 py-2 text-xs font-mono border border-neutral-200 rounded-lg focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-4 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-100 rounded-lg cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-4 py-2 text-xs font-semibold bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 cursor-pointer"
                    >
                      {submitting
                        ? 'Submitting...'
                        : isRejected
                        ? 'Resubmit Payment Proof'
                        : 'Submit 2,500 FRW Proof'}
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
