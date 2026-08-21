'use client';

import React from 'react';
import { 
  Navigation, 
  Layers, 
  Compass, 
  LocateFixed, 
  LogOut, 
  X,
  Languages,
  Sun,
  Moon,
  Globe
} from 'lucide-react';
import { Language, Translations } from '@/lib/i18n';

interface QuickControlsProps {
  followCar: boolean;
  onToggleFollowCar: () => void;
  pitch3D: boolean;
  onTogglePitch3D: () => void;
  onRecenter: () => void;
  mapStyleKey: string;
  onCycleMapStyle: () => void;
  hasSelectedRoute: boolean;
  onClearSelectedRoute: () => void;
  onLogout: () => void;
  lang: Language;
  onToggleLanguage: () => void;
  t: Translations;
}

export const QuickControls: React.FC<QuickControlsProps> = ({
  followCar,
  onToggleFollowCar,
  pitch3D,
  onTogglePitch3D,
  onRecenter,
  mapStyleKey,
  onCycleMapStyle,
  hasSelectedRoute,
  onClearSelectedRoute,
  onLogout,
  lang,
  onToggleLanguage,
  t,
}) => {
  return (
    <div className="absolute top-4 right-4 z-30 flex flex-col gap-2.5 items-end">
      {/* Clear Selected History Route */}
      {hasSelectedRoute && (
        <button
          type="button"
          onClick={onClearSelectedRoute}
          className="flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-[var(--card-bg)] backdrop-blur-md border border-[var(--card-border)] text-xs font-semibold text-emerald-500 shadow-xl hover:bg-emerald-500/10 active:scale-95 transition-all"
        >
          <X className="w-3.5 h-3.5" />
          <span>{t.exitRoute}</span>
        </button>
      )}

      {/* Language Switcher (PT / EN) */}
      <button
        type="button"
        title={`${t.language}: ${lang.toUpperCase()}`}
        onClick={onToggleLanguage}
        className="h-10 px-3 rounded-2xl bg-[var(--card-bg)] hover:bg-[var(--card-sub)] active:scale-95 backdrop-blur-md border border-[var(--card-border)] text-xs font-black text-[var(--text-primary)] flex items-center gap-1.5 shadow-xl transition-all"
      >
        <Languages className="w-4 h-4 text-emerald-500" />
        <span>{lang === 'pt' ? 'PT' : 'EN'}</span>
      </button>

      {/* Follow Vehicle Mode Toggle */}
      <button
        type="button"
        title={t.followCar}
        onClick={onToggleFollowCar}
        className={`w-10 h-10 rounded-2xl flex items-center justify-center backdrop-blur-md border shadow-xl transition-all active:scale-95 ${
          followCar
            ? 'bg-emerald-500 text-slate-950 border-emerald-500 shadow-emerald-500/30 font-bold'
            : 'bg-[var(--card-bg)] text-slate-600 dark:text-slate-300 border-[var(--card-border)] hover:text-emerald-500'
        }`}
      >
        <Navigation className={`w-4 h-4 ${followCar ? 'fill-current' : ''}`} />
      </button>

      {/* Recenter */}
      <button
        type="button"
        title={t.recenter}
        onClick={onRecenter}
        className="w-10 h-10 rounded-2xl bg-[var(--card-bg)] hover:bg-[var(--card-sub)] active:scale-95 backdrop-blur-md border border-[var(--card-border)] text-slate-600 dark:text-slate-300 hover:text-[var(--text-primary)] flex items-center justify-center shadow-xl transition-all"
      >
        <LocateFixed className="w-4 h-4" />
      </button>

      {/* 2D / 3D Toggle (Defaults to 2D) */}
      <button
        type="button"
        title={t.toggle3d}
        onClick={onTogglePitch3D}
        className={`w-10 h-10 rounded-2xl flex items-center justify-center backdrop-blur-md border shadow-xl transition-all active:scale-95 ${
          pitch3D
            ? 'bg-emerald-500/20 border-emerald-500 text-emerald-500 font-black'
            : 'bg-[var(--card-bg)] text-slate-600 dark:text-slate-300 border-[var(--card-border)] hover:text-[var(--text-primary)]'
        }`}
      >
        <span className="text-xs font-black">{pitch3D ? '3D' : '2D'}</span>
      </button>

      {/* Map Style & Theme Switcher */}
      <button
        type="button"
        title={`${t.mapStyle}: ${mapStyleKey}`}
        onClick={onCycleMapStyle}
        className="w-10 h-10 rounded-2xl bg-[var(--card-bg)] hover:bg-[var(--card-sub)] active:scale-95 backdrop-blur-md border border-[var(--card-border)] text-slate-600 dark:text-slate-300 hover:text-[var(--text-primary)] flex items-center justify-center shadow-xl transition-all"
      >
        <Layers className="w-4 h-4" />
      </button>

      {/* Lock / Logout */}
      <button
        type="button"
        title={t.logout}
        onClick={onLogout}
        className="w-10 h-10 rounded-2xl bg-[var(--card-bg)] hover:bg-red-500/20 active:scale-95 backdrop-blur-md border border-[var(--card-border)] hover:border-red-500/50 text-slate-500 hover:text-red-500 flex items-center justify-center shadow-xl transition-all mt-1"
      >
        <LogOut className="w-4 h-4" />
      </button>
    </div>
  );
};
