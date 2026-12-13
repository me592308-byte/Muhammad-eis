import { FormEvent, useEffect, useState } from 'react';
import { signInWithPopup, signOut, User } from 'firebase/auth';
import {
  AlertTriangle,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import {
  generateSaltHex,
  getRateLimitStatus,
  hashPinWithSalt,
  recordFailedAttempt,
  resetRateLimit,
  verifyPinWithSalt,
} from '../lib/security';
import {
  checkAdminAccess,
  fetchAdminPinConfig,
  saveAdminPinConfig,
} from '../services/portfolioService';
import { AdminPinConfig } from '../types/portfolio';
import { ResponsiveModal } from './ResponsiveModal';

interface AdminAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User | null;
  onAuthenticated: () => void;
}

export function AdminAuthModal({
  isOpen,
  onClose,
  currentUser,
  onAuthenticated,
}: AdminAuthModalProps) {
  const [step, setStep] = useState<'login' | 'pin_verify' | 'pin_setup'>('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [pinConfig, setPinConfig] = useState<AdminPinConfig | null>(null);

  const [pinInput, setPinInput] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [lockCountdown, setLockCountdown] = useState(0);

  useEffect(() => {
    if (!isOpen) return;
    const rl = getRateLimitStatus('admin_auth');
    if (rl.isLocked) setLockCountdown(rl.remainingSec);

    if (currentUser) {
      verifyAdminAndPin(currentUser);
    } else {
      setStep('login');
    }
  }, [isOpen, currentUser]);

  useEffect(() => {
    if (lockCountdown <= 0) return;
    const t = setInterval(() => {
      setLockCountdown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [lockCountdown]);

  const verifyAdminAndPin = async (user: User) => {
    setLoading(true);
    setError('');
    try {
      const isAdmin = await checkAdminAccess(user);
      if (!isAdmin) {
        const state = recordFailedAttempt('admin_auth', 5, 60000);
        if (state.lockedUntil > Date.now()) {
          setLockCountdown(60);
        }
        await signOut(auth);
        setStep('login');
        setError('দুঃখিত, এই অ্যাকাউন্টটির অ্যাডমিন অ্যাক্সেস নেই। অনুমোদিত ইমেইল দিয়ে লগইন করুন।');
        return;
      }

      resetRateLimit('admin_auth');
      const cfg = await fetchAdminPinConfig();
      if (!cfg) {
        setPinConfig(null);
        setStep('pin_setup');
        return;
      }
      if (!cfg.isPinEnabled) {
        onAuthenticated();
        return;
      }
      setPinConfig(cfg);
      setStep('pin_verify');
    } catch {
      setError('অ্যাডমিন যাচাই করতে সমস্যা হয়েছে।');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    const rl = getRateLimitStatus('admin_auth');
    if (rl.isLocked) {
      setLockCountdown(rl.remainingSec);
      setError(`অতিরিক্ত ভুল চেষ্টার কারণে ${rl.remainingSec} সেকেন্ড অপেক্ষা করুন।`);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const result = await signInWithPopup(auth, googleProvider);
      await verifyAdminAndPin(result.user);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user')) {
        setError('লগইন পপআপ বন্ধ করা হয়েছে।');
      } else {
        setError('গুগল সাইন-ইন সম্পন্ন করা যায়নি। আবার চেষ্টা করুন।');
      }
      setLoading(false);
    }
  };

  const handlePinVerify = async (e: FormEvent) => {
    e.preventDefault();
    if (!pinConfig) return;

    const rl = getRateLimitStatus('admin_pin');
    if (rl.isLocked) {
      setLockCountdown(rl.remainingSec);
      setError(`ভুল PIN-এর কারণে সাময়িক লকআউট: ${rl.remainingSec} সেকেন্ড বাকি।`);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const valid = await verifyPinWithSalt(pinInput.trim(), pinConfig.pinSalt, pinConfig.pinHash);
      if (!valid) {
        const state = recordFailedAttempt('admin_pin', 5, 60000);
        if (state.lockedUntil > Date.now()) {
          setLockCountdown(60);
        }
        setError('ভুল PIN কোড দেওয়া হয়েছে।');
        setPinInput('');
        setLoading(false);
        return;
      }
      resetRateLimit('admin_pin');
      setPinInput('');
      if (pinConfig.mustChangePin) {
        setStep('pin_setup');
      } else {
        onAuthenticated();
      }
    } catch {
      setError('PIN যাচাইয়ে ত্রুটি ঘটেছে।');
    } finally {
      setLoading(false);
    }
  };

  const handleSetupPin = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^\d{4,8}$/.test(newPin)) {
      setError('PIN অবশ্যই ৪ থেকে ৮ সংখ্যার (Digits) হতে হবে।');
      return;
    }
    if (newPin !== confirmPin) {
      setError('দুটি PIN মিলছে না।');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const salt = generateSaltHex(16);
      const hash = await hashPinWithSalt(newPin, salt);
      await saveAdminPinConfig({
        isPinEnabled: true,
        pinHash: hash,
        pinSalt: salt,
        mustChangePin: false,
      });
      setNewPin('');
      setConfirmPin('');
      onAuthenticated();
    } catch {
      setError('PIN সংরক্ষণ করা যায়নি।');
    } finally {
      setLoading(false);
    }
  };

  const handleSkipPinSetup = async () => {
    setLoading(true);
    setError('');
    try {
      await saveAdminPinConfig({
        isPinEnabled: false,
        pinHash: '',
        pinSalt: '',
        mustChangePin: false,
      });
      onAuthenticated();
    } catch {
      setError('সেটিংস সংরক্ষণ করা যায়নি।');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ResponsiveModal
      isOpen={isOpen}
      onClose={onClose}
      title="নিরাপদ অ্যাডমিন অ্যাক্সেস"
      subtitle="Firebase Authentication ও অতিরিক্ত PIN সুরক্ষা"
      maxWidthClass="max-w-md"
    >
      <div className="space-y-5">
        {lockCountdown > 0 && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span className="font-mono-tabular">
              সাময়িক লকআউট সক্রিয় ({lockCountdown} সেকেন্ড পর আবার চেষ্টা করুন)
            </span>
          </div>
        )}

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs leading-relaxed">
            {error}
          </div>
        )}

        {step === 'login' && (
          <div className="space-y-4 text-center py-2">
            <div className="w-12 h-12 rounded-2xl bg-zinc-100 text-zinc-800 flex items-center justify-center mx-auto">
              <Lock className="w-5 h-5" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-base font-semibold text-zinc-900">
                Google অ্যাকাউন্ট দিয়ে সাইন-ইন করুন
              </h3>
              <p className="text-xs text-zinc-500 leading-relaxed">
                শুধুমাত্র অনুমোদিত অ্যাডমিন অ্যাকাউন্ট সার্ভার-সাইড সিকিউরিটি রুলসের মাধ্যমে ড্যাশবোর্ডে প্রবেশ করতে পারবেন।
              </p>
            </div>
            <button
              type="button"
              disabled={loading || lockCountdown > 0}
              onClick={handleGoogleLogin}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl accent-bg text-sm font-medium hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ShieldCheck className="w-4 h-4" />
              )}
              {loading ? 'যাচাই করা হচ্ছে...' : 'Google দিয়ে অ্যাডমিন লগইন'}
            </button>
          </div>
        )}

        {step === 'pin_verify' && (
          <form onSubmit={handlePinVerify} className="space-y-4">
            <div className="flex items-center justify-between p-3 rounded-xl bg-zinc-50 border border-zinc-200 text-xs">
              <span className="text-zinc-600 truncate">অ্যাকাউন্ট: {currentUser?.email}</span>
              <button
                type="button"
                onClick={() => signOut(auth)}
                className="text-zinc-500 hover:text-zinc-900 inline-flex items-center gap-1 shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                সাইন আউট
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-700" htmlFor="admin-pin-verify">
                সেকেন্ডারি অ্যাডমিন PIN দিন
              </label>
              <input
                id="admin-pin-verify"
                type="password"
                inputMode="numeric"
                autoFocus
                required
                minLength={4}
                maxLength={8}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                placeholder="••••"
                className="w-full px-4 py-3 rounded-xl border border-zinc-200 text-center text-lg tracking-[0.4em] font-mono-tabular focus:outline-none focus:border-zinc-900"
              />
            </div>

            <button
              type="submit"
              disabled={loading || lockCountdown > 0}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl accent-bg text-sm font-medium hover:opacity-90 disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
              PIN যাচাই ও প্রবেশ করুন
            </button>
          </form>
        )}

        {step === 'pin_setup' && (
          <form onSubmit={handleSetupPin} className="space-y-4">
            <div className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-200 space-y-1">
              <p className="text-xs font-semibold text-zinc-900">
                অতিরিক্ত নিরাপত্তা PIN সেট করুন (প্রথম লগইন)
              </p>
              <p className="text-xs text-zinc-500 leading-relaxed">
                Firebase Authentication-এর পাশাপাশি দ্বিতীয় স্তরের সুরক্ষার জন্য একটি ৪–৮ সংখ্যার ব্যক্তিগত PIN সেট করতে পারেন।
              </p>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-zinc-700" htmlFor="new-pin">
                  নতুন PIN (৪–৮ সংখ্যা)
                </label>
                <input
                  id="new-pin"
                  type="password"
                  inputMode="numeric"
                  required
                  minLength={4}
                  maxLength={8}
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="যেমন: 4829"
                  className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 text-center tracking-[0.3em] font-mono-tabular focus:outline-none focus:border-zinc-900"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-zinc-700" htmlFor="confirm-pin">
                  PIN নিশ্চিত করুন
                </label>
                <input
                  id="confirm-pin"
                  type="password"
                  inputMode="numeric"
                  required
                  minLength={4}
                  maxLength={8}
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="পুনরায় দিন"
                  className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 text-center tracking-[0.3em] font-mono-tabular focus:outline-none focus:border-zinc-900"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl accent-bg text-sm font-medium hover:opacity-90 disabled:opacity-50"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                PIN সেভ করে ড্যাশবোর্ডে যান
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={handleSkipPinSetup}
                className="w-full min-h-[40px] px-4 py-2 rounded-xl border border-zinc-200 text-xs font-medium text-zinc-600 hover:bg-zinc-50 transition-colors"
              >
                এখনই নয় (শুধু Google Auth ব্যবহার করুন)
              </button>
            </div>
          </form>
        )}
      </div>
    </ResponsiveModal>
  );
}
