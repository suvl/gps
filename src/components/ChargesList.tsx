'use client';

import React from 'react';
import { Zap, Clock, MapPin, BatteryCharging, DollarSign } from 'lucide-react';
import { ChargeSummary } from '@/lib/types';

interface ChargesListProps {
  charges: ChargeSummary[];
  loading: boolean;
}

export const ChargesList: React.FC<ChargesListProps> = ({ charges, loading }) => {
  if (loading) {
    return (
      <div className="space-y-3 py-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-28 bg-slate-800/40 rounded-3xl animate-pulse" />
        ))}
      </div>
    );
  }

  if (charges.length === 0) {
    return (
      <div className="text-center py-10 text-slate-400 text-xs">
        No recent charging sessions found.
      </div>
    );
  }

  return (
    <div className="space-y-3 pb-6">
      {charges.map((charge) => {
        const startDate = new Date(charge.startDate);
        const timeFormatted = startDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const dateFormatted = startDate.toLocaleDateString([], { month: 'short', day: 'numeric' });

        return (
          <div
            key={charge.id}
            className="p-4 rounded-3xl bg-slate-900/70 border border-slate-800/80 shadow-md"
          >
            {/* Header info */}
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-white">{dateFormatted}</span>
                <span className="text-[10px] text-slate-400 font-medium">{timeFormatted}</span>
              </div>
              <div className="flex items-center gap-1 text-cyan-400 font-black text-sm">
                <Zap className="w-4 h-4 fill-current" />
                <span>+{charge.energyAddedKwh} kWh</span>
              </div>
            </div>

            {/* Address / Location */}
            <div className="flex items-center gap-2 text-xs text-slate-300 my-2">
              <MapPin className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
              <span className="truncate">{charge.address}</span>
            </div>

            {/* Battery SoC Progress Jump */}
            <div className="flex items-center gap-2 text-xs font-semibold my-2.5">
              <div className="flex items-center gap-1.5 text-slate-400">
                <span>{charge.startBatteryLevel}%</span>
                <span className="text-slate-600">➔</span>
                <span className="text-cyan-300 font-bold">{charge.endBatteryLevel}%</span>
              </div>
              <span className="text-[10px] text-slate-500 font-normal">
                (+{Math.max(0, charge.endRangeKm - charge.startRangeKm)} km added)
              </span>
            </div>

            {/* Bottom info */}
            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-800">
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-slate-500" />
                {charge.durationMin} mins
              </span>
              {charge.cost !== null && (
                <span className="flex items-center gap-0.5 text-amber-400 font-bold">
                  {charge.cost.toFixed(2)} €
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
