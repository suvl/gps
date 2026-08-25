'use client';

import React from 'react';
import { Gauge, Zap, Moon, ParkingSquare } from 'lucide-react';
import { CarTelemetry } from '@/lib/types';
import { Translations } from '@/lib/i18n';

interface VehicleStatusWidgetProps {
  telemetry: CarTelemetry;
  t: Translations;
  className?: string;
  onClick?: () => void;
}

export const VehicleStatusWidget: React.FC<VehicleStatusWidgetProps> = ({
  telemetry,
  t,
  className = '',
  onClick,
}) => {
  const isDriving = telemetry.state === 'driving' || (telemetry.speed !== undefined && telemetry.speed > 0);
  const isCharging = telemetry.state === 'charging' || (telemetry.chargerPower !== undefined && telemetry.chargerPower > 0);
  const isAsleep = telemetry.state === 'asleep';

  let dotColor = 'bg-amber-500';
  let dotPingColor = 'bg-amber-400';
  let icon = <ParkingSquare className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />;
  let label = t.parked;

  if (isCharging) {
    dotColor = 'bg-cyan-500';
    dotPingColor = 'bg-cyan-400';
    icon = <Zap className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-400 animate-bounce" />;
    label = telemetry.chargerPower > 0 ? `${telemetry.chargerPower} kW` : t.charging;
  } else if (isAsleep) {
    dotColor = 'bg-slate-500';
    dotPingColor = 'bg-slate-400';
    icon = <Moon className="w-3.5 h-3.5 text-slate-400" />;
    label = t.asleep;
  } else if (isDriving) {
    dotColor = 'bg-emerald-500';
    dotPingColor = 'bg-emerald-400';
    icon = <Gauge className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400 animate-pulse" />;
    label = `${telemetry.speed || 0} km/h`;
  } else {
    // Parked
    dotColor = 'bg-amber-500';
    dotPingColor = 'bg-amber-400';
    icon = <ParkingSquare className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />;
    label = t.parked;
  }

  return (
    <div
      onClick={onClick}
      title={isDriving ? `${t.driving}: ${telemetry.speed || 0} km/h` : label}
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-[var(--card-bg)] backdrop-blur-xl border border-[var(--card-border)] shadow-xl select-none text-[var(--text-primary)] transition-all duration-200 ${
        onClick ? 'cursor-pointer hover:bg-[var(--card-sub)] active:scale-95' : ''
      } ${className}`}
    >
      {/* Live Status Indicator Dot */}
      <span className="relative flex h-2 w-2 items-center justify-center">
        {(isDriving || isCharging) && (
          <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${dotPingColor} opacity-75`} />
        )}
        <span className={`relative inline-flex rounded-full h-2 w-2 ${dotColor}`} />
      </span>

      {/* Icon & Label */}
      <div className="flex items-center gap-1.5">
        {icon}
        <span className="text-xs font-black tracking-tight text-[var(--text-primary)] tabular-nums">
          {label}
        </span>
      </div>
    </div>
  );
};
