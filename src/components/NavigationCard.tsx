'use client';

import React from 'react';
import { Navigation, Clock, Zap, AlertTriangle } from 'lucide-react';
import { CarTelemetry } from '@/lib/types';
import { Translations } from '@/lib/i18n';

interface NavigationCardProps {
  telemetry: CarTelemetry;
  t: Translations;
}

export const NavigationCard: React.FC<NavigationCardProps> = ({ telemetry, t }) => {
  if (!telemetry.activeRouteDestination || telemetry.activeRouteDestination === 'nil') return null;

  return (
    <div className="w-full bg-gradient-to-r from-emerald-100/90 to-slate-100/90 dark:from-emerald-950/60 dark:to-slate-900/90 border border-emerald-400/50 dark:border-emerald-500/40 rounded-3xl p-4 mb-4 shadow-xl backdrop-blur-md">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <Navigation className="w-5 h-5 fill-current" />
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              {t.activeNavigation}
            </span>
            <h3 className="text-sm font-bold text-[var(--text-primary)] leading-tight line-clamp-1">
              {telemetry.activeRouteDestination}
            </h3>
          </div>
        </div>

        {/* ETA badge */}
        {telemetry.activeRouteMinutesToArrival !== null && (
          <div className="flex flex-col items-end">
            <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold text-base">
              <Clock className="w-4 h-4" />
              <span>{telemetry.activeRouteMinutesToArrival}m</span>
            </div>
            <span className="text-[10px] text-slate-500 dark:text-slate-400">{t.eta}</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-slate-300 dark:border-slate-800/80">
        {telemetry.activeRouteEnergyAtArrival !== null && (
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <Zap className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
            <span>{t.batteryOnArrival}: <strong className="text-[var(--text-primary)]">{telemetry.activeRouteEnergyAtArrival}%</strong></span>
          </div>
        )}

        {telemetry.activeRouteTrafficMinutesDelay !== null && telemetry.activeRouteTrafficMinutesDelay > 0 && (
          <div className="flex items-center gap-2 text-xs text-amber-600 dark:text-amber-400 justify-end">
            <AlertTriangle className="w-4 h-4" />
            <span>+{telemetry.activeRouteTrafficMinutesDelay}m {t.trafficDelay}</span>
          </div>
        )}
      </div>
    </div>
  );
};
