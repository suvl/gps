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
  Wind, 
  Clock, 
  MapPin,
  TrendingUp,
  TrendingDown
} from 'lucide-react';
import { CarTelemetry } from '@/lib/types';

interface TelemetryCardProps {
  telemetry: CarTelemetry;
}

export const TelemetryCard: React.FC<TelemetryCardProps> = ({ telemetry }) => {
  const isCharging = telemetry.state === 'charging' || (telemetry.chargerPower > 0);
  const isDriving = telemetry.state === 'driving';

  // Battery bar color
  const batteryPct = telemetry.batteryLevel || 0;
  let batteryColor = 'bg-electro-accent';
  let batteryTextColor = 'text-electro-accent';

  if (batteryPct <= 20) {
    batteryColor = 'bg-red-500';
    batteryTextColor = 'text-red-400';
  } else if (batteryPct <= 40) {
    batteryColor = 'bg-amber-400';
    batteryTextColor = 'text-amber-400';
  }

  return (
    <div className="space-y-4">
      {/* Top Address & Geofence Card */}
      <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-slate-800 flex items-center justify-center text-slate-400 flex-shrink-0">
            <MapPin className="w-4 h-4 text-electro-accent" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-white truncate">
              {telemetry.geofence ? `📍 ${telemetry.geofence}` : (telemetry.address || 'Location acquired')}
            </div>
            {telemetry.geofence && telemetry.address && (
              <div className="text-[10px] text-slate-400 truncate">{telemetry.address}</div>
            )}
          </div>
        </div>
        {telemetry.elevation !== null && (
          <span className="text-[10px] font-semibold text-slate-400 bg-slate-800/80 px-2 py-1 rounded-lg flex-shrink-0 ml-2">
            {telemetry.elevation}m alt
          </span>
        )}
      </div>

      {/* Hero Battery & Range Section */}
      <div className="bg-gradient-to-b from-slate-800/70 to-slate-900/90 border border-slate-700/60 rounded-3xl p-5 shadow-2xl relative overflow-hidden">
        {/* Glow overlay */}
        <div className={`absolute -top-16 -right-16 w-36 h-36 rounded-full blur-3xl opacity-20 ${isCharging ? 'bg-cyan-400' : 'bg-emerald-400'}`} />

        <div className="flex items-start justify-between mb-4">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
              State of Charge
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className={`text-5xl font-black tracking-tight ${batteryTextColor}`}>
                {batteryPct}%
              </span>
              {telemetry.usableBatteryLevel !== telemetry.batteryLevel && (
                <span className="text-xs text-slate-400">
                  ({telemetry.usableBatteryLevel}% usable)
                </span>
              )}
            </div>
          </div>

          <div className="text-right">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
              Estimated Range
            </span>
            <div className="text-3xl font-extrabold text-white mt-1">
              {telemetry.estBatteryRangeKm || telemetry.ratedBatteryRangeKm || 0}
              <span className="text-xs font-medium text-slate-400 ml-1">km</span>
            </div>
            {telemetry.ratedBatteryRangeKm > 0 && (
              <div className="text-[10px] text-slate-400">
                Rated: {telemetry.ratedBatteryRangeKm} km
              </div>
            )}
          </div>
        </div>

        {/* Battery Progress Bar */}
        <div className="w-full h-3.5 bg-slate-950/80 rounded-full p-0.5 border border-slate-700/80 relative overflow-hidden mb-3">
          <div
            className={`h-full rounded-full transition-all duration-500 ${batteryColor} ${isCharging ? 'animate-pulse' : ''}`}
            style={{ width: `${Math.min(100, Math.max(0, batteryPct))}%` }}
          />
        </div>

        {/* Quick status tags under battery */}
        <div className="flex items-center justify-between text-xs text-slate-300 pt-1">
          <div className="flex items-center gap-1.5">
            {isCharging ? (
              <span className="flex items-center gap-1 text-cyan-400 font-bold">
                <BatteryCharging className="w-4 h-4 animate-bounce" /> Charging Active
              </span>
            ) : isDriving ? (
              <span className="flex items-center gap-1 text-emerald-400 font-bold">
                <Car className="w-4 h-4" /> Driving ({telemetry.speed} km/h)
              </span>
            ) : (
              <span className="flex items-center gap-1 text-slate-400">
                <Battery className="w-4 h-4" /> Standby
              </span>
            )}
          </div>

          {telemetry.power !== 0 && (
            <div className="flex items-center gap-1 text-xs font-semibold">
              {telemetry.power > 0 ? (
                <span className="text-amber-400 flex items-center gap-0.5">
                  <TrendingUp className="w-3.5 h-3.5" /> {telemetry.power} kW
                </span>
              ) : (
                <span className="text-emerald-400 flex items-center gap-0.5">
                  <TrendingDown className="w-3.5 h-3.5" /> {Math.abs(telemetry.power)} kW regen
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Charging Details Box (if charging) */}
      {isCharging && (
        <div className="bg-cyan-950/40 border border-cyan-700/50 rounded-3xl p-4 shadow-xl">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-black uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-cyan-400" /> Charging Telemetry
            </span>
            {telemetry.chargingState && (
              <span className="text-[10px] font-bold uppercase bg-cyan-900/80 text-cyan-200 px-2 py-0.5 rounded-full border border-cyan-600/40">
                {telemetry.chargingState}
              </span>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="bg-slate-900/80 rounded-2xl p-2.5 border border-cyan-900/40">
              <span className="text-[10px] text-slate-400 font-bold block">POWER</span>
              <span className="text-base font-black text-cyan-300">{telemetry.chargerPower} kW</span>
            </div>
            <div className="bg-slate-900/80 rounded-2xl p-2.5 border border-cyan-900/40">
              <span className="text-[10px] text-slate-400 font-bold block">ADDED</span>
              <span className="text-base font-black text-white">{telemetry.chargeEnergyAdded} kWh</span>
            </div>
            <div className="bg-slate-900/80 rounded-2xl p-2.5 border border-cyan-900/40">
              <span className="text-[10px] text-slate-400 font-bold block">FULL IN</span>
              <span className="text-base font-black text-white">
                {telemetry.timeToFullCharge ? `${telemetry.timeToFullCharge}h` : '—'}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2.5 pt-2 border-t border-cyan-900/40">
            <span>Voltage: {telemetry.chargerVoltage}V ({telemetry.chargerPhases || 1}~)</span>
            <span>Current: {telemetry.chargerActualCurrent}A</span>
          </div>
        </div>
      )}

      {/* Quick Metrics Grid */}
      <div className="grid grid-cols-2 gap-3">
        {/* Climate & Temperatures */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-3xl p-4 shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-400 flex items-center gap-1.5">
              <Thermometer className="w-4 h-4 text-cyan-400" /> Climate
            </span>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                telemetry.isClimateOn
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 animate-pulse'
                  : 'bg-slate-800 text-slate-500'
              }`}
            >
              {telemetry.isClimateOn ? 'ON' : 'OFF'}
            </span>
          </div>

          <div className="flex items-center justify-between mt-3">
            <div>
              <span className="text-[10px] text-slate-400 block font-semibold">INSIDE</span>
              <span className="text-lg font-black text-white">
                {telemetry.insideTemp !== null ? `${telemetry.insideTemp}°C` : '—'}
              </span>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-slate-400 block font-semibold">OUTSIDE</span>
              <span className="text-lg font-black text-white">
                {telemetry.outsideTemp !== null ? `${telemetry.outsideTemp}°C` : '—'}
              </span>
            </div>
          </div>
        </div>

        {/* Security & Locks */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-3xl p-4 shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-400 flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-electro-accent" /> Security
            </span>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                telemetry.sentryMode
                  ? 'bg-red-500/20 text-red-400 border border-red-500/40'
                  : 'bg-slate-800 text-slate-500'
              }`}
            >
              {telemetry.sentryMode ? 'SENTRY ON' : 'SENTRY OFF'}
            </span>
          </div>

          <div className="flex items-center justify-between mt-3">
            <div className="flex items-center gap-1.5">
              {telemetry.locked ? (
                <Lock className="w-5 h-5 text-emerald-400" />
              ) : (
                <Unlock className="w-5 h-5 text-amber-400" />
              )}
              <span className="text-sm font-bold text-white">
                {telemetry.locked ? 'Locked' : 'Unlocked'}
              </span>
            </div>
            {telemetry.isUserPresent && (
              <span className="text-[10px] font-semibold text-cyan-400 bg-cyan-950/80 px-2 py-0.5 rounded-lg border border-cyan-800/40">
                Driver Present
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Closures Schematic (Doors / Windows / Trunk / Frunk) */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-3xl p-4 shadow-lg">
        <div className="text-xs font-bold text-slate-400 mb-3 flex items-center justify-between">
          <span>Vehicle Closures</span>
          <span className="text-[10px] text-slate-500">
            {telemetry.doorsOpen || telemetry.trunkOpen || telemetry.frunkOpen || telemetry.windowsOpen
              ? 'Open Detected'
              : 'All Closed'}
          </span>
        </div>

        <div className="grid grid-cols-4 gap-2 text-center text-[11px]">
          <div className={`p-2 rounded-2xl border ${telemetry.frunkOpen ? 'bg-amber-500/20 border-amber-500/50 text-amber-300' : 'bg-slate-800/50 border-slate-700/40 text-slate-400'}`}>
            <span className="block font-bold">Frunk</span>
            <span className="text-[10px]">{telemetry.frunkOpen ? 'Open' : 'Closed'}</span>
          </div>
          <div className={`p-2 rounded-2xl border ${telemetry.doorsOpen ? 'bg-amber-500/20 border-amber-500/50 text-amber-300' : 'bg-slate-800/50 border-slate-700/40 text-slate-400'}`}>
            <span className="block font-bold">Doors</span>
            <span className="text-[10px]">{telemetry.doorsOpen ? 'Open' : 'Closed'}</span>
          </div>
          <div className={`p-2 rounded-2xl border ${telemetry.trunkOpen ? 'bg-amber-500/20 border-amber-500/50 text-amber-300' : 'bg-slate-800/50 border-slate-700/40 text-slate-400'}`}>
            <span className="block font-bold">Trunk</span>
            <span className="text-[10px]">{telemetry.trunkOpen ? 'Open' : 'Closed'}</span>
          </div>
          <div className={`p-2 rounded-2xl border ${telemetry.windowsOpen ? 'bg-amber-500/20 border-amber-500/50 text-amber-300' : 'bg-slate-800/50 border-slate-700/40 text-slate-400'}`}>
            <span className="block font-bold">Windows</span>
            <span className="text-[10px]">{telemetry.windowsOpen ? 'Vented' : 'Closed'}</span>
          </div>
        </div>
      </div>

      {/* Odometer & Lifetime Info */}
      <div className="bg-slate-900/40 border border-slate-800/60 rounded-2xl p-3 flex items-center justify-between text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <Gauge className="w-4 h-4 text-slate-500" />
          <span>Odometer: <strong className="text-slate-200">{telemetry.odometer.toLocaleString()} km</strong></span>
        </div>
        {telemetry.since && (
          <span className="text-[10px] text-slate-500">
            Since: {new Date(telemetry.since).toLocaleDateString()}
          </span>
        )}
      </div>
    </div>
  );
};
