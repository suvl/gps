'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Lock, ShieldAlert, RefreshCw, KeyRound, AlertCircle, ArrowRight, ShieldCheck } from 'lucide-react';
import { Translations } from '@/lib/i18n';

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement | string,
        params: {
          sitekey: string;
          theme?: 'auto' | 'light' | 'dark';
          callback?: (token: string) => void;
          'error-callback'?: (error: unknown) => void;
          'expired-callback'?: () => void;
        }
      ) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId?: string) => void;
    };
  }
}

interface AuthModalProps {
  onSuccess: (authData?: { role?: 'master' | 'normal' | null; portalLocked?: boolean }) => void;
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
  const [turnstileToken, setTurnstileToken] = useState<string>('');

  const turnstileContainerRef = useRef<HTMLDivElement | null>(null);
  const turnstileWidgetId = useRef<string | null>(null);

  const fetchAuthStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/check');
      const data = await res.json();
      if (data.authenticated) {
        onSuccess({ role: data.role, portalLocked: data.portalLocked });
        return;
      }
      setRequiresCaptcha(data.requiresCaptcha);
      if (data.captchaType) setCaptchaType(data.captchaType);
      if (data.captchaSiteKey) setCaptchaSiteKey(data.captchaSiteKey);

      if (data.requiresCaptcha) {
        if (data.captchaType === 'svg') {
          loadSvgCaptcha();
        }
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

  // Load and render Cloudflare Turnstile if required
  useEffect(() => {
    if (!requiresCaptcha || captchaType !== 'turnstile' || !captchaSiteKey) return;

    let isMounted = true;

    const renderTurnstile = () => {
      if (!isMounted || !turnstileContainerRef.current || !window.turnstile) return;

      try {
        // Clear previous widget
        if (turnstileWidgetId.current) {
          window.turnstile.remove(turnstileWidgetId.current);
          turnstileWidgetId.current = null;
        }

        const widgetId = window.turnstile.render(turnstileContainerRef.current, {
          sitekey: captchaSiteKey,
          theme: 'dark',
          callback: (token: string) => {
            if (isMounted) {
              setTurnstileToken(token);
              setError(null);
            }
          },
          'error-callback': () => {
            if (isMounted) {
              // Fallback to SVG captcha if Turnstile fails
              setCaptchaType('svg');
              loadSvgCaptcha();
            }
          },
          'expired-callback': () => {
            if (isMounted) {
              setTurnstileToken('');
            }
          },
        });
        turnstileWidgetId.current = widgetId;
      } catch (err) {
        console.error('Turnstile render error:', err);
      }
    };

    if (window.turnstile) {
      renderTurnstile();
    } else {
      // Inject Turnstile script
      const existingScript = document.getElementById('cf-turnstile-script');
      if (!existingScript) {
        const script = document.createElement('script');
        script.id = 'cf-turnstile-script';
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.async = true;
        script.defer = true;
        script.onload = () => {
          renderTurnstile();
        };
        document.head.appendChild(script);
      } else {
        existingScript.addEventListener('load', renderTurnstile);
      }
    }

    return () => {
      isMounted = false;
      if (turnstileWidgetId.current && window.turnstile) {
        try {
          window.turnstile.remove(turnstileWidgetId.current);
        } catch {
          // ignore
        }
        turnstileWidgetId.current = null;
      }
    };
  }, [requiresCaptcha, captchaType, captchaSiteKey]);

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

    let tokenToSend = '';
    if (requiresCaptcha) {
      if (captchaType === 'turnstile') {
        if (!turnstileToken) {
          setError(t.captchaRequiredError);
          return;
        }
        tokenToSend = turnstileToken;
      } else {
        if (!captchaInput.trim()) {
          setError(t.captchaRequiredError);
          return;
        }
        tokenToSend = captchaInput.trim();
      }
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pin: pinToSubmit,
          captchaToken: tokenToSend,
          captchaId: svgCaptcha?.id,
          captchaType,
        }),
      });

      const data = await res.json();
      if (data.success) {
        onSuccess({ role: data.role, portalLocked: data.portalLocked });
      } else {
        setError(data.error || t.incorrectPin);
        setPin('');
        setRequiresCaptcha(data.requiresCaptcha);
        if (data.captchaType) setCaptchaType(data.captchaType);
        if (data.captchaSiteKey) setCaptchaSiteKey(data.captchaSiteKey);

        if (data.requiresCaptcha) {
          if (data.captchaType === 'svg') {
            loadSvgCaptcha();
          } else if (window.turnstile && turnstileWidgetId.current) {
            window.turnstile.reset(turnstileWidgetId.current);
            setTurnstileToken('');
          }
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

  const displaySlots = Math.max(4, pin.length);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 dark:bg-black/80 backdrop-blur-md p-4">
      <div className="w-full max-w-sm bg-[var(--card-bg)] border border-[var(--card-border)] rounded-3xl p-5 sm:p-6 shadow-2xl text-[var(--text-primary)] flex flex-col items-center max-h-[95vh] overflow-y-auto">
        {/* Header Icon */}
        <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center mb-3 sm:mb-4 text-emerald-500 shadow-lg shadow-emerald-500/10 flex-shrink-0">
          {requiresCaptcha ? <ShieldAlert className="w-7 h-7 sm:w-8 sm:h-8 text-amber-500" /> : <Lock className="w-7 h-7 sm:w-8 sm:h-8" />}
        </div>

        <h1 className="text-lg sm:text-xl font-bold tracking-wide">{t.vehicleSecurity}</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4 text-center">
          {requiresCaptcha
            ? t.securityCheckRequired
            : t.enterPin}
        </p>

        {/* Dynamic PIN Indicator */}
        <div className="flex items-center justify-center gap-2 mb-4 min-h-[28px] px-3 py-1.5 rounded-2xl bg-[var(--card-sub)] border border-[var(--card-sub-border)]">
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
          <div className="flex items-center gap-2 text-xs text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-950/40 border border-red-300 dark:border-red-800/50 px-3 py-2 rounded-xl mb-3 w-full text-center justify-center">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Cloudflare Turnstile CAPTCHA */}
        {requiresCaptcha && captchaType === 'turnstile' && (
          <div className="w-full bg-[var(--card-sub)] border border-[var(--card-sub-border)] rounded-2xl p-3 mb-3 flex flex-col items-center">
            <div className="flex items-center justify-between w-full mb-2">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                {t.securityVerification}
              </span>
              <button
                type="button"
                onClick={() => {
                  setCaptchaType('svg');
                  loadSvgCaptcha();
                }}
                className="text-[10px] text-emerald-500 hover:underline font-semibold"
              >
                {t.refresh}
              </button>
            </div>
            <div ref={turnstileContainerRef} className="my-1 min-h-[65px] flex items-center justify-center" />
          </div>
        )}

        {/* SVG Fallback CAPTCHA */}
        {requiresCaptcha && captchaType === 'svg' && (
          <div className="w-full bg-[var(--card-sub)] border border-[var(--card-sub-border)] rounded-2xl p-3 mb-3 flex flex-col items-center">
            <div className="flex items-center justify-between w-full mb-2">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">{t.securityVerification}</span>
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
                className="rounded-xl overflow-hidden border border-slate-300 dark:border-slate-700 mb-2 bg-[#0f172a]"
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
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3 w-full max-w-[260px] mb-3">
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
          className="w-full max-w-[260px] py-3 rounded-2xl bg-emerald-500 text-slate-950 font-bold text-sm tracking-wide hover:bg-emerald-400 active:scale-[0.98] transition-all disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 cursor-pointer"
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
