'use client';

import React, { useState } from 'react';
import { Users, Radio, Signal, X } from 'lucide-react';
import { Translations } from '@/lib/i18n';

interface LiveViewersWidgetProps {
  count?: number;
  t: Translations;
  className?: string;
}

export const LiveViewersWidget: React.FC<LiveViewersWidgetProps> = ({
  count = 1,
  t,
  className = '',
}) => {
  const [showTooltip, setShowTooltip] = useState(false);
  const displayCount = Math.max(1, count);

  return (
    <div className={`relative inline-flex items-center ${className}`}>
      {/* Main Glassmorphic Pill */}
      <button
        type="button"
        onClick={() => setShowTooltip((prev) => !prev)}
        className="group flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-[var(--card-bg)] hover:bg-[var(--card-sub)] active:scale-95 backdrop-blur-xl border border-[var(--card-border)] shadow-xl transition-all duration-200 cursor-pointer select-none text-[var(--text-primary)]"
        title={`${t.liveViewers}: ${displayCount} ${t.activeConnections}`}
      >
        {/* Pulsing Live Dot */}
        <span className="relative flex h-2.5 w-2.5 items-center justify-center">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 dark:bg-rose-500 opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500" />
        </span>

        {/* Live Badge */}
        <span className="text-[10px] font-black tracking-wider uppercase text-rose-500 dark:text-rose-400">
          {t.live}
        </span>

        <span className="text-slate-300 dark:text-slate-700 text-xs font-light">|</span>

        {/* Viewers Count & Icon */}
        <div className="flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400 group-hover:scale-110 transition-transform" />
          <span className="text-xs font-black text-[var(--text-primary)] tabular-nums">
            {displayCount}
          </span>
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 hidden sm:inline">
            {t.watching}
          </span>
        </div>
      </button>

      {/* Info Popover / Tooltip */}
      {showTooltip && (
        <>
          {/* Backdrop on mobile for easy dismissal */}
          <div
            className="fixed inset-0 z-40 bg-transparent"
            onClick={() => setShowTooltip(false)}
          />
          <div className="absolute top-full left-0 mt-2 z-50 w-64 p-3.5 rounded-2xl bg-[var(--card-bg)] backdrop-blur-2xl border border-[var(--card-border)] shadow-2xl animate-in fade-in zoom-in-95 duration-150 text-[var(--text-primary)]">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-[var(--card-border)]">
              <div className="flex items-center gap-1.5 text-xs font-black text-emerald-500">
                <Radio className="w-3.5 h-3.5 animate-pulse" />
                <span>{t.liveViewers}</span>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowTooltip(false);
                }}
                className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 hover:text-[var(--text-primary)] transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                <span className="flex items-center gap-1.5">
                  <Signal className="w-3.5 h-3.5 text-emerald-500" />
                  <span>{t.activeConnections}</span>
                </span>
                <span className="font-extrabold text-[var(--text-primary)] bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded-full text-[11px]">
                  {displayCount}
                </span>
              </div>
              <p className="text-[10px] text-slate-400 dark:text-slate-400 leading-relaxed pt-1 border-t border-[var(--card-border)]">
                {t.liveStreamingExplanation || 'Transmissão de telemetria em direto via ligação em tempo real.'}
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
