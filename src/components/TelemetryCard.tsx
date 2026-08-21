'use client';

import React from 'react';
import { 
  BatteryCharging, 
  Battery, 
  Gauge, 
  Thermometer, 
  Lock, 
  Unlock, 
  Shield, 
  Zap, 
  Car, 
  MapPin,
  TrendingUp,
  TrendingDown
} from 'lucide-react';
import { CarTelemetry } from '@/lib/types';
import { Translations } from '@/lib/i18n';

interface TelemetryCardProps {
  telemetry: CarTelemetry;
  t: Translations;
}

export const TelemetryCard: React.FC<TelemetryCardProps> = ({ telemetry, t }) => {
  const isCharging = telemetry.state === 'charging' || (telemetry.chargerPower > 0);
  const isDriving = telemetry.state === 'driving';

  // Battery bar color
  const batteryPct = telemetry.batteryLevel || 0;
  let batteryColor = 'bg-emerald-500 dark:bg-emerald-400';
  let batteryTextColor = 'text-emerald-500 dark:text-emerald-400';

  if (batteryPct <= 20) {
    batteryColor = 'bg-red-500';
    batteryTextColor = 'text-red-500 dark:text-red-400';
  } else if (batteryPct <= 40) {
    batteryColor = 'bg-amber-500 dark:bg-amber-400';
    batteryTextColor = 'text-amber-500 dark:text-amber-400';
  }

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Top Address & Geofence Card */}
      <div className="bg-[var(--card-sub)] border border-[var(--card-sub-border)] rounded-2xl p-3 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-400 flex-shrink-0">
            <MapPin className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-[var(--text-primary)] truncate">
              {telemetry.geofence ? `📍 ${telemetry.geofence}` : (telemetry.address || t.locationAcquired)}
            </div>
            {telemetry.geofence && telemetry.address && (
              <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{telemetry.address}</div>
            )}
          </div>
        </div>
        {telemetry.elevation !== null && (
          <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-400 bg-slate-200 dark:bg-slate-800/80 px-2 py-1 rounded-lg flex-shrink-0 ml-2">
            {telemetry.elevation}m
          </span>
        )}
      </div>

      {/* Hero Battery & Range Section */}
      <div className="bg-gradient-to-b from-slate-100/90 to-slate-200/90 dark:from-slate-800/70 dark:to-slate-900/90 border border-slate-300/80 dark:border-slate-700/60 rounded-3xl p-4 sm:p-5 shadow-xl relative overflow-hidden">
        {/* Glow overlay */}
        <div className={`absolute -top-16 -right-16 w-36 h-36 rounded-full blur-3xl opacity-25 ${isCharging ? 'bg-cyan-400' : 'bg-emerald-400'}`} />

        <div className="flex items-start justify-between mb-3 sm:mb-4">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-500 dark:text-slate-400">
              {t.stateOfCharge}
            </span>
            <div className="flex items-baseline gap-1.5 sm:gap-2 mt-1">
              <span className={`text-4xl sm:text-5xl font-black tracking-tight ${batteryTextColor}`}>
                {batteryPct}%
              </span>
              {telemetry.usableBatteryLevel !== telemetry.batteryLevel && (
                <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400">
                  ({telemetry.usableBatteryLevel}% {t.usable})
                </span>
              )}
            </div>
          </div>

          <div className="text-right">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-500 dark:text-slate-400">
              {t.estimatedRange}
            </span>
            <div className="text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)] mt-1">
              {telemetry.estBatteryRangeKm || telemetry.ratedBatteryRangeKm || 0}
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 ml-1">km</span>
            </div>
            {telemetry.ratedBatteryRangeKm > 0 && (
              <div className="text-[9px] sm:text-[10px] text-slate-500 dark:text-slate-400">
                {t.rated}: {telemetry.ratedBatteryRangeKm} km
              </div>
            )}
          </div>
        </div>

        {/* Battery Progress Bar */}
        <div className="w-full h-3 sm:h-3.5 bg-slate-300 dark:bg-slate-950/80 rounded-full p-0.5 border border-slate-300 dark:border-slate-700/80 relative overflow-hidden mb-3">
          <div
            className={`h-full rounded-full transition-all duration-500 ${batteryColor} ${isCharging ? 'animate-pulse' : ''}`}
            style={{ width: `${Math.min(100, Math.max(0, batteryPct))}%` }}
          />
        </div>

        {/* Quick status tags under battery */}
        <div className="flex items-center justify-between text-[11px] sm:text-xs text-slate-700 dark:text-slate-300 pt-1">
          <div className="flex items-center gap-1.5 min-w-0">
            {isCharging ? (
              <span className="flex items-center gap-1 text-cyan-600 dark:text-cyan-400 font-bold truncate">
                <BatteryCharging className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-bounce flex-shrink-0" /> {t.chargingActive}
              </span>
            ) : isDriving ? (
              <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold truncate">
                <Car className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0" /> {t.driving} ({telemetry.speed} km/h)
              </span>
            ) : (
              <span className="flex items-center gap-1 text-slate-500 dark:text-slate-400 truncate">
                <Battery className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0" /> {t.standby}
              </span>
            )}
          </div>

          {telemetry.power !== 0 && (
            <div className="flex items-center gap-1 text-[11px] sm:text-xs font-semibold flex-shrink-0 ml-2">
              {telemetry.power > 0 ? (
                <span className="text-amber-600 dark:text-amber-400 flex items-center gap-0.5">
                  <TrendingUp className="w-3.5 h-3.5" /> {telemetry.power} kW
                </span>
              ) : (
                <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5">
                  <TrendingDown className="w-3.5 h-3.5" /> {Math.abs(telemetry.power)} kW {t.regen}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Charging Details Box (if charging) */}
      {isCharging && (
        <div className="bg-cyan-50 dark:bg-cyan-950/40 border border-cyan-300 dark:border-cyan-700/50 rounded-3xl p-3.5 sm:p-4 shadow-xl">
          <div className="flex items-center justify-between gap-1 mb-3">
            <span className="text-[11px] sm:text-xs font-black uppercase tracking-wider text-cyan-800 dark:text-cyan-300 flex items-center gap-1.5 min-w-0 truncate">
              <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-500 flex-shrink-0" /> <span className="truncate">{t.chargingTelemetry}</span>
            </span>
            {telemetry.chargingState && (
              <span className="text-[9px] sm:text-[10px] font-bold uppercase bg-cyan-200 dark:bg-cyan-900/80 text-cyan-900 dark:text-cyan-200 px-2 py-0.5 rounded-full border border-cyan-400 dark:border-cyan-600/40 flex-shrink-0">
                {telemetry.chargingState}
              </span>
            )}
          </div>

          <div className="grid grid-cols-3 gap-1.5 sm:gap-2 text-center">
            <div className="bg-white/80 dark:bg-slate-900/80 rounded-2xl p-2 sm:p-2.5 border border-cyan-200 dark:border-cyan-900/40 shadow-sm min-w-0">
              <span className="text-[9px] sm:text-[10px] text-slate-500 dark:text-slate-400 font-bold block truncate">{t.power}</span>
              <span className="text-sm sm:text-base font-black text-cyan-700 dark:text-cyan-300 block truncate">{telemetry.chargerPower} kW</span>
            </div>
            <div className="bg-white/80 dark:bg-slate-900/80 rounded-2xl p-2 sm:p-2.5 border border-cyan-200 dark:border-cyan-900/40 shadow-sm min-w-0">
              <span className="text-[9px] sm:text-[10px] text-slate-500 dark:text-slate-400 font-bold block truncate">{t.added}</span>
              <span className="text-sm sm:text-base font-black text-[var(--text-primary)] block truncate">{telemetry.chargeEnergyAdded} kWh</span>
            </div>
            <div className="bg-white/80 dark:bg-slate-900/80 rounded-2xl p-2 sm:p-2.5 border border-cyan-200 dark:border-cyan-900/40 shadow-sm min-w-0">
              <span className="text-[9px] sm:text-[10px] text-slate-500 dark:text-slate-400 font-bold block truncate">{t.fullIn}</span>
              <span className="text-sm sm:text-base font-black text-[var(--text-primary)] block truncate">
                {telemetry.timeToFullCharge ? `${telemetry.timeToFullCharge}h` : '—'}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between text-[10px] sm:text-[11px] text-slate-600 dark:text-slate-400 mt-2.5 pt-2 border-t border-cyan-200 dark:border-cyan-900/40">
            <span>{t.voltage}: {telemetry.chargerVoltage}V ({telemetry.chargerPhases || 1}~)</span>
            <span>{t.current}: {telemetry.chargerActualCurrent}A</span>
          </div>
        </div>
      )}

      {/* Quick Metrics Grid (Responsive 2 Columns with no overflow) */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
        {/* Climate & Temperatures Card */}
        <div className="bg-[var(--card-sub)] border border-[var(--card-sub-border)] rounded-2xl sm:rounded-3xl p-3 sm:p-4 shadow-md flex flex-col justify-between min-w-0">
          <div className="flex items-center justify-between gap-1 mb-2">
            <span className="text-[11px] sm:text-xs font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1 min-w-0 truncate">
              <Thermometer className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-500 dark:text-cyan-400 flex-shrink-0" />
              <span className="truncate">{t.climate}</span>
            </span>
            <span
              className={`text-[9px] sm:text-[10px] font-bold px-1.5 sm:px-2 py-0.5 rounded-full flex-shrink-0 whitespace-nowrap ${
                telemetry.isClimateOn
                  ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/40 animate-pulse'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
              }`}
            >
              {telemetry.isClimateOn ? t.climateOn : t.climateOff}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1 mt-1 pt-1.5 border-t border-slate-200/50 dark:border-slate-800/60">
            <div className="min-w-0">
              <span className="text-[9px] sm:text-[10px] text-slate-500 dark:text-slate-400 block font-semibold truncate">{t.inside}</span>
              <span className="text-sm sm:text-base font-black text-[var(--text-primary)] block truncate">
                {telemetry.insideTemp !== null ? `${telemetry.insideTemp}°C` : '—'}
              </span>
            </div>
            <div className="min-w-0 text-right">
              <span className="text-[9px] sm:text-[10px] text-slate-500 dark:text-slate-400 block font-semibold truncate">{t.outside}</span>
              <span className="text-sm sm:text-base font-black text-[var(--text-primary)] block truncate">
                {telemetry.outsideTemp !== null ? `${telemetry.outsideTemp}°C` : '—'}
              </span>
            </div>
          </div>
        </div>

        {/* Security & Locks Card */}
        <div className="bg-[var(--card-sub)] border border-[var(--card-sub-border)] rounded-2xl sm:rounded-3xl p-3 sm:p-4 shadow-md flex flex-col justify-between min-w-0">
          <div className="flex items-center justify-between gap-1 mb-2">
            <span className="text-[11px] sm:text-xs font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1 min-w-0 truncate">
              <Shield className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-500 dark:text-emerald-400 flex-shrink-0" />
              <span className="truncate">{t.security}</span>
            </span>
            <span
              className={`text-[9px] sm:text-[10px] font-bold px-1.5 sm:px-2 py-0.5 rounded-full flex-shrink-0 whitespace-nowrap ${
                telemetry.sentryMode
                  ? 'bg-red-500/20 text-red-600 dark:text-red-400 border border-red-500/40'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
              }`}
            >
              {telemetry.sentryMode ? t.sentryOn : t.sentryOff}
            </span>
          </div>

          <div className="flex items-center justify-between gap-1 mt-1 pt-1.5 border-t border-slate-200/50 dark:border-slate-800/60">
            <div className="flex items-center gap-1 min-w-0">
              {telemetry.locked ? (
                <Lock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
              ) : (
                <Unlock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-600 dark:text-amber-400 flex-shrink-0" />
              )}
              <span className="text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate">
                {telemetry.locked ? t.locked : t.unlocked}
              </span>
            </div>
            {telemetry.isUserPresent && (
              <span className="text-[9px] font-semibold text-cyan-600 dark:text-cyan-400 bg-cyan-100 dark:bg-cyan-950/80 px-1.5 py-0.5 rounded-md border border-cyan-300 dark:border-cyan-800/40 whitespace-nowrap flex-shrink-0">
                {t.driverPresent}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Closures Schematic (Doors / Windows / Trunk / Frunk) */}
      <div className="bg-[var(--card-sub)] border border-[var(--card-sub-border)] rounded-2xl sm:rounded-3xl p-3.5 sm:p-4 shadow-md">
        <div className="text-[11px] sm:text-xs font-bold text-slate-500 dark:text-slate-400 mb-2.5 flex items-center justify-between">
          <span>{t.closures}</span>
          <span className="text-[10px] text-slate-500">
            {telemetry.doorsOpen || telemetry.trunkOpen || telemetry.frunkOpen || telemetry.windowsOpen
              ? t.openDetected
              : t.allClosed}
          </span>
        </div>

        <div className="grid grid-cols-4 gap-1.5 sm:gap-2 text-center text-[10px] sm:text-[11px]">
          <div className={`p-1.5 sm:p-2 rounded-xl sm:rounded-2xl border ${telemetry.frunkOpen ? 'bg-amber-500/20 border-amber-500/50 text-amber-600 dark:text-amber-300' : 'bg-slate-100 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700/40 text-slate-600 dark:text-slate-400'}`}>
            <span className="block font-bold truncate">{t.frunk}</span>
            <span className="text-[9px] sm:text-[10px]">{telemetry.frunkOpen ? t.open : t.closed}</span>
          </div>
          <div className={`p-1.5 sm:p-2 rounded-xl sm:rounded-2xl border ${telemetry.doorsOpen ? 'bg-amber-500/20 border-amber-500/50 text-amber-600 dark:text-amber-300' : 'bg-slate-100 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700/40 text-slate-600 dark:text-slate-400'}`}>
            <span className="block font-bold truncate">{t.doors}</span>
            <span className="text-[9px] sm:text-[10px]">{telemetry.doorsOpen ? t.open : t.closed}</span>
          </div>
          <div className={`p-1.5 sm:p-2 rounded-xl sm:rounded-2xl border ${telemetry.trunkOpen ? 'bg-amber-500/20 border-amber-500/50 text-amber-600 dark:text-amber-300' : 'bg-slate-100 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700/40 text-slate-600 dark:text-slate-400'}`}>
            <span className="block font-bold truncate">{t.trunk}</span>
            <span className="text-[9px] sm:text-[10px]">{telemetry.trunkOpen ? t.open : t.closed}</span>
          </div>
          <div className={`p-1.5 sm:p-2 rounded-xl sm:rounded-2xl border ${telemetry.windowsOpen ? 'bg-amber-500/20 border-amber-500/50 text-amber-600 dark:text-amber-300' : 'bg-slate-100 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700/40 text-slate-600 dark:text-slate-400'}`}>
            <span className="block font-bold truncate">{t.windows}</span>
            <span className="text-[9px] sm:text-[10px]">{telemetry.windowsOpen ? t.vented : t.closed}</span>
          </div>
        </div>
      </div>

      {/* Odometer & Lifetime Info */}
      <div className="bg-[var(--card-sub)] border border-[var(--card-sub-border)] rounded-2xl p-2.5 sm:p-3 flex items-center justify-between text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 shadow-sm">
        <div className="flex items-center gap-1.5 min-w-0">
          <Gauge className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-500 flex-shrink-0" />
          <span className="truncate">{t.odometer}: <strong className="text-[var(--text-primary)]">{telemetry.odometer.toLocaleString()} km</strong></span>
        </div>
        {telemetry.since && (
          <span className="text-[9px] sm:text-[10px] text-slate-500 flex-shrink-0 ml-2">
            {t.since}: {new Date(telemetry.since).toLocaleDateString()}
          </span>
        )}
      </div>
    </div>
  );
};
