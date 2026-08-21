'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Lock, ShieldAlert, RefreshCw, KeyRound, AlertCircle } from 'lucide-react';

interface AuthModalProps {
  onSuccess: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ onSuccess }) => {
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
    if (pin.length < 6) {
      const nextPin = pin + num;
      setPin(nextPin);
      setError(null);
      if (nextPin.length === 6 && !requiresCaptcha) {
        submitLogin(nextPin);
      }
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
    if (pinToSubmit.length !== 6) {
      setError('Please enter a 6-digit PIN.');
      return;
    }

    if (requiresCaptcha && captchaType === 'svg' && !captchaInput.trim()) {
      setError('Please enter the CAPTCHA code.');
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
        setError(data.error || 'Authentication failed');
        setPin('');
        setRequiresCaptcha(data.requiresCaptcha);
        if (data.requiresCaptcha) {
          loadSvgCaptcha();
        }
      }
    } catch {
      setError('Connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-fade-in">
      <div className="w-full max-w-sm bg-electro-card border border-electro-cardBorder rounded-3xl p-6 shadow-2xl text-white flex flex-col items-center">
        {/* Header Icon */}
        <div className="w-16 h-16 rounded-2xl bg-electro-accent/10 border border-electro-accent/30 flex items-center justify-center mb-4 text-electro-accent shadow-lg shadow-electro-accent/10">
          {requiresCaptcha ? <ShieldAlert className="w-8 h-8 text-electro-warn" /> : <Lock className="w-8 h-8" />}
        </div>

        <h1 className="text-xl font-bold tracking-wide">Vehicle Security</h1>
        <p className="text-xs text-electro-textMuted mt-1 mb-6 text-center">
          {requiresCaptcha
            ? 'Security check required after multiple attempts'
            : 'Enter 6-digit PIN to access live tracking'}
        </p>

        {/* 6-dot PIN indicator */}
        <div className="flex items-center gap-3 mb-6">
          {[...Array(6)].map((_, i) => {
            const filled = i < pin.length;
            return (
              <div
                key={i}
                className={`w-4 h-4 rounded-full transition-all duration-200 ${
                  filled
                    ? 'bg-electro-accent scale-110 shadow-md shadow-electro-accent/50'
                    : 'border border-gray-600 bg-gray-800/40'
                }`}
              />
            );
          })}
        </div>

        {/* Error message */}
        {error && (
          <div className="flex items-center gap-2 text-xs text-electro-danger bg-red-950/40 border border-red-800/50 px-3 py-2 rounded-xl mb-4 w-full text-center justify-center">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* CAPTCHA Challenge if required */}
        {requiresCaptcha && captchaType === 'svg' && (
          <div className="w-full bg-slate-900/90 border border-slate-700/60 rounded-2xl p-4 mb-4 flex flex-col items-center">
            <div className="flex items-center justify-between w-full mb-2">
              <span className="text-xs font-medium text-slate-300">Security Verification</span>
              <button
                type="button"
                onClick={loadSvgCaptcha}
                className="text-xs text-electro-accent hover:underline flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" /> Refresh
              </button>
            </div>
            {svgCaptcha && (
              <div
                className="rounded-xl overflow-hidden border border-slate-700 mb-3 bg-[#151b28]"
                dangerouslySetInnerHTML={{ __html: svgCaptcha.svg }}
              />
            )}
            <input
              type="text"
              placeholder="Enter CAPTCHA text"
              value={captchaInput}
              onChange={(e) => setCaptchaInput(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-center text-sm tracking-widest text-white uppercase focus:outline-none focus:border-electro-accent"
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
              className="w-full aspect-square rounded-2xl bg-slate-800/60 hover:bg-slate-700/80 active:scale-95 border border-slate-700/40 text-xl font-semibold text-white flex items-center justify-center transition-all shadow-sm"
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            onClick={handleClear}
            className="w-full aspect-square rounded-2xl bg-slate-800/30 hover:bg-slate-800/60 active:scale-95 border border-slate-700/20 text-xs font-semibold text-slate-400 flex items-center justify-center transition-all"
          >
            CLEAR
          </button>
          <button
            type="button"
            onClick={() => handleKeyPress('0')}
            className="w-full aspect-square rounded-2xl bg-slate-800/60 hover:bg-slate-700/80 active:scale-95 border border-slate-700/40 text-xl font-semibold text-white flex items-center justify-center transition-all shadow-sm"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleDelete}
            className="w-full aspect-square rounded-2xl bg-slate-800/30 hover:bg-slate-800/60 active:scale-95 border border-slate-700/20 text-sm font-semibold text-slate-400 flex items-center justify-center transition-all"
          >
            ⌫
          </button>
        </div>

        {/* Submit button when captcha is required */}
        {requiresCaptcha && (
          <button
            type="button"
            disabled={loading || pin.length !== 6}
            onClick={() => submitLogin()}
            className="w-full mt-2 py-3 rounded-2xl bg-electro-accent text-slate-950 font-bold text-sm tracking-wide hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-electro-accent/20"
          >
            <KeyRound className="w-4 h-4" />
            {loading ? 'Verifying...' : 'Unlock Vehicle'}
          </button>
        )}
      </div>
    </div>
  );
};
