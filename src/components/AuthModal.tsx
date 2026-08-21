'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Lock, ShieldAlert, RefreshCw, KeyRound, AlertCircle, ArrowRight } from 'lucide-react';
import { Translations } from '@/lib/i18n';

interface AuthModalProps {
  onSuccess: () => void;
  t: Translations;
}

export const AuthModal: React.FC<AuthModalProps> = ({ onSuccess, t }) => {
  const [pin, setPin] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [requiresCaptcha, setRequiresCaptcha] = useState<boolean>(false);
  const [captchaType, setCaptchaType] = useState<'turnstile' | 'hcaptcha' | 'svg'>('svg');
  const [captchaSiteKey, setCaptchaSiteKey] = useState<string>('');
  const [svgCaptcha, setSvgCaptcha] = useState<{ id: string; svg: string } | null>(null);
  const [captchaInput, setCaptchaInput] = useState<string>('');

  const fetchAuthStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/check');
      const data = await res.json();
      if (data.authenticated) {
        onSuccess();
        return;
      }
      setRequiresCaptcha(data.requiresCaptcha);
      setCaptchaType(data.captchaType);
      setCaptchaSiteKey(data.captchaSiteKey);

      if (data.requiresCaptcha && data.captchaType === 'svg') {
        loadSvgCaptcha();
      }
    } catch {
      // ignore
    }
  }, [onSuccess]);

  const loadSvgCaptcha = async () => {
    try {
      const res = await fetch('/api/auth/captcha');
      const data = await res.json();
      setSvgCaptcha(data);
      setCaptchaInput('');
    } catch (e) {
      console.error('Failed to load captcha', e);
    }
  };

  useEffect(() => {
    fetchAuthStatus();
  }, [fetchAuthStatus]);

  const handleKeyPress = (num: string) => {
    if (pin.length < 12) {
      setPin((prev) => prev + num);
      setError(null);
    }
  };

  const handleDelete = () => {
    setPin((prev) => prev.slice(0, -1));
    setError(null);
  };

  const handleClear = () => {
    setPin('');
    setError(null);
  };

  const submitLogin = async (pinToSubmit = pin) => {
    if (pinToSubmit.length < 4) {
      setError(t.pinLengthError);
      return;
    }

    if (requiresCaptcha && captchaType === 'svg' && !captchaInput.trim()) {
      setError(t.captchaRequiredError);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pin: pinToSubmit,
          captchaToken: captchaInput.trim(),
          captchaId: svgCaptcha?.id,
          captchaType,
        }),
      });

      const data = await res.json();
      if (data.success) {
        onSuccess();
      } else {
        setError(data.error || t.incorrectPin);
        setPin('');
        setRequiresCaptcha(data.requiresCaptcha);
        if (data.requiresCaptcha) {
          loadSvgCaptcha();
        }
      }
    } catch {
      setError(t.connectionError);
    } finally {
      setLoading(false);
    }
  };

  // Support physical keyboard typing
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (requiresCaptcha && captchaType === 'svg' && document.activeElement?.tagName === 'INPUT') {
        return;
      }
      if (/^[0-9]$/.test(e.key)) {
        handleKeyPress(e.key);
      } else if (e.key === 'Backspace') {
        handleDelete();
      } else if (e.key === 'Escape') {
        handleClear();
      } else if (e.key === 'Enter') {
        if (pin.length >= 4) {
          submitLogin();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pin, requiresCaptcha, captchaType, submitLogin]);

  // Determine number of dot slots to display (min 4, or pin length if greater)
  const displaySlots = Math.max(4, pin.length);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 dark:bg-black/80 backdrop-blur-md p-4">
      <div className="w-full max-w-sm bg-[var(--card-bg)] border border-[var(--card-border)] rounded-3xl p-6 shadow-2xl text-[var(--text-primary)] flex flex-col items-center">
        {/* Header Icon */}
        <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center mb-4 text-emerald-500 shadow-lg shadow-emerald-500/10">
          {requiresCaptcha ? <ShieldAlert className="w-8 h-8 text-amber-500" /> : <Lock className="w-8 h-8" />}
        </div>

        <h1 className="text-xl font-bold tracking-wide">{t.vehicleSecurity}</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-5 text-center">
          {requiresCaptcha
            ? t.securityCheckRequired
            : t.enterPin}
        </p>

        {/* Dynamic PIN Indicator */}
        <div className="flex items-center justify-center gap-2.5 mb-5 min-h-[28px] px-3 py-1.5 rounded-2xl bg-[var(--card-sub)] border border-[var(--card-sub-border)]">
          {pin.length === 0 ? (
            <div className="flex items-center gap-2">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="w-3.5 h-3.5 rounded-full border border-dashed border-slate-400 dark:border-slate-600 opacity-60"
                />
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-2 flex-wrap justify-center">
              {[...Array(displaySlots)].map((_, i) => {
                const filled = i < pin.length;
                return (
                  <div
                    key={i}
                    className={`w-3.5 h-3.5 rounded-full transition-all duration-150 ${
                      filled
                        ? 'bg-emerald-500 scale-110 shadow-md shadow-emerald-500/50'
                        : 'border border-slate-300 dark:border-slate-600 bg-slate-200/50 dark:bg-slate-800/40'
                    }`}
                  />
                );
              })}
            </div>
          )}
        </div>

        {/* Error message */}
        {error && (
          <div className="flex items-center gap-2 text-xs text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-950/40 border border-red-300 dark:border-red-800/50 px-3 py-2 rounded-xl mb-4 w-full text-center justify-center">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* CAPTCHA Challenge if required */}
        {requiresCaptcha && captchaType === 'svg' && (
          <div className="w-full bg-[var(--card-sub)] border border-[var(--card-sub-border)] rounded-2xl p-4 mb-4 flex flex-col items-center">
            <div className="flex items-center justify-between w-full mb-2">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">{t.securityVerification}</span>
              <button
                type="button"
                onClick={loadSvgCaptcha}
                className="text-xs text-emerald-500 hover:underline flex items-center gap-1 font-semibold"
              >
                <RefreshCw className="w-3 h-3" /> {t.refresh}
              </button>
            </div>
            {svgCaptcha && (
              <div
                className="rounded-xl overflow-hidden border border-slate-300 dark:border-slate-700 mb-3 bg-[#0f172a]"
                dangerouslySetInnerHTML={{ __html: svgCaptcha.svg }}
              />
            )}
            <input
              type="text"
              placeholder={t.enterCaptcha}
              value={captchaInput}
              onChange={(e) => setCaptchaInput(e.target.value)}
              className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-center text-sm tracking-widest text-[var(--text-primary)] uppercase focus:outline-none focus:border-emerald-500"
              maxLength={6}
            />
          </div>
        )}

        {/* Numpad */}
        <div className="grid grid-cols-3 gap-3 w-full max-w-[260px] mb-4">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleKeyPress(digit)}
              className="w-full aspect-square rounded-2xl bg-[var(--card-sub)] hover:bg-emerald-500/10 active:scale-95 border border-[var(--card-sub-border)] text-xl font-semibold text-[var(--text-primary)] flex items-center justify-center transition-all shadow-sm"
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            onClick={handleClear}
            className="w-full aspect-square rounded-2xl bg-[var(--card-sub)] hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95 border border-[var(--card-sub-border)] text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center justify-center transition-all"
          >
            {t.clear}
          </button>
          <button
            type="button"
            onClick={() => handleKeyPress('0')}
            className="w-full aspect-square rounded-2xl bg-[var(--card-sub)] hover:bg-emerald-500/10 active:scale-95 border border-[var(--card-sub-border)] text-xl font-semibold text-[var(--text-primary)] flex items-center justify-center transition-all shadow-sm"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleDelete}
            className="w-full aspect-square rounded-2xl bg-[var(--card-sub)] hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95 border border-[var(--card-sub-border)] text-sm font-semibold text-slate-500 dark:text-slate-400 flex items-center justify-center transition-all"
          >
            ⌫
          </button>
        </div>

        {/* Submit / Unlock button */}
        <button
          type="button"
          disabled={loading || pin.length < 4}
          onClick={() => submitLogin()}
          className="w-full max-w-[260px] py-3.5 rounded-2xl bg-emerald-500 text-slate-950 font-bold text-sm tracking-wide hover:bg-emerald-400 active:scale-[0.98] transition-all disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 cursor-pointer"
        >
          {loading ? (
            <div className="w-5 h-5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
          ) : (
            <KeyRound className="w-4 h-4" />
          )}
          <span>{loading ? t.verifying : t.unlockVehicle}</span>
          {!loading && <ArrowRight className="w-4 h-4 ml-1 opacity-70" />}
        </button>
      </div>
    </div>
  );
};
