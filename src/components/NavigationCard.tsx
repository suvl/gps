'use client';

import React from 'react';
import { Navigation, Clock, Zap, AlertTriangle } from 'lucide-react';
import { CarTelemetry } from '@/lib/types';

interface NavigationCardProps {
  telemetry: CarTelemetry;
}

export const NavigationCard: React.FC<NavigationCardProps> = ({ telemetry }) => {
  if (!telemetry.activeRouteDestination) return null;

  return (
    <div className="w-full bg-gradient-to-r from-emerald-950/60 to-slate-900/90 border border-electro-accent/40 rounded-3xl p-4 mb-4 shadow-xl backdrop-blur-md">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-electro-accent/10 border border-electro-accent/30 flex items-center justify-center text-electro-accent">
            <Navigation className="w-5 h-5 fill-current" />
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-electro-accent">
              Active Navigation
            </span>
            <h3 className="text-sm font-bold text-white leading-tight line-clamp-1">
              {telemetry.activeRouteDestination}
            </h3>
          </div>
        </div>

        {/* ETA badge */}
        {telemetry.activeRouteMinutesToArrival !== null && (
          <div className="flex flex-col items-end">
            <div className="flex items-center gap-1 text-electro-accent font-bold text-base">
              <Clock className="w-4 h-4" />
              <span>{telemetry.activeRouteMinutesToArrival}m</span>
            </div>
            <span className="text-[10px] text-slate-400">ETA</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-slate-800/80">
        {telemetry.activeRouteEnergyAtArrival !== null && (
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <Zap className="w-4 h-4 text-emerald-400" />
            <span>Battery on arrival: <strong className="text-white">{telemetry.activeRouteEnergyAtArrival}%</strong></span>
          </div>
        )}

        {telemetry.activeRouteTrafficMinutesDelay !== null && telemetry.activeRouteTrafficMinutesDelay > 0 && (
          <div className="flex items-center gap-2 text-xs text-amber-400 justify-end">
            <AlertTriangle className="w-4 h-4" />
            <span>+{telemetry.activeRouteTrafficMinutesDelay}m traffic delay</span>
          </div>
        )}
      </div>
    </div>
  );
};
