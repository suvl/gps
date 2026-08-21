'use client';

import React from 'react';
import { 
  Navigation, 
  Layers, 
  Compass, 
  LocateFixed, 
  LogOut, 
  X 
} from 'lucide-react';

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
}) => {
  return (
    <div className="absolute top-4 right-4 z-30 flex flex-col gap-2.5 items-end">
      {/* Clear Selected History Route */}
      {hasSelectedRoute && (
        <button
          type="button"
          onClick={onClearSelectedRoute}
          className="flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-electro-card/90 backdrop-blur-md border border-electro-cardBorder text-xs font-semibold text-electro-accent shadow-xl hover:bg-electro-card active:scale-95 transition-all"
        >
          <X className="w-3.5 h-3.5" />
          <span>Exit Route</span>
        </button>
      )}

      {/* Follow Vehicle Mode Toggle */}
      <button
        type="button"
        title="Follow Car"
        onClick={onToggleFollowCar}
        className={`w-11 h-11 rounded-2xl flex items-center justify-center backdrop-blur-md border shadow-xl transition-all active:scale-95 ${
          followCar
            ? 'bg-electro-accent text-slate-950 border-electro-accent shadow-electro-accent/30 font-bold'
            : 'bg-electro-card/85 text-slate-300 border-electro-cardBorder hover:text-white'
        }`}
      >
        <Navigation className={`w-5 h-5 ${followCar ? 'fill-current' : ''}`} />
      </button>

      {/* Recenter */}
      <button
        type="button"
        title="Recenter"
        onClick={onRecenter}
        className="w-11 h-11 rounded-2xl bg-electro-card/85 hover:bg-electro-card active:scale-95 backdrop-blur-md border border-electro-cardBorder text-slate-300 hover:text-white flex items-center justify-center shadow-xl transition-all"
      >
        <LocateFixed className="w-5 h-5" />
      </button>

      {/* 3D Tilt Toggle */}
      <button
        type="button"
        title="Toggle 3D View"
        onClick={onTogglePitch3D}
        className={`w-11 h-11 rounded-2xl flex items-center justify-center backdrop-blur-md border shadow-xl transition-all active:scale-95 ${
          pitch3D
            ? 'bg-electro-accent/20 border-electro-accent text-electro-accent font-black'
            : 'bg-electro-card/85 text-slate-300 border-electro-cardBorder hover:text-white'
        }`}
      >
        <Compass className={`w-5 h-5 ${pitch3D ? 'rotate-45 text-electro-accent' : ''} transition-transform`} />
      </button>

      {/* Map Style Switcher */}
      <button
        type="button"
        title={`Map Style: ${mapStyleKey}`}
        onClick={onCycleMapStyle}
        className="w-11 h-11 rounded-2xl bg-electro-card/85 hover:bg-electro-card active:scale-95 backdrop-blur-md border border-electro-cardBorder text-slate-300 hover:text-white flex items-center justify-center shadow-xl transition-all"
      >
        <Layers className="w-5 h-5" />
      </button>

      {/* Lock / Logout */}
      <button
        type="button"
        title="Lock & Logout"
        onClick={onLogout}
        className="w-11 h-11 rounded-2xl bg-slate-900/80 hover:bg-red-950/80 active:scale-95 backdrop-blur-md border border-slate-700/60 hover:border-red-600/60 text-slate-400 hover:text-red-400 flex items-center justify-center shadow-xl transition-all mt-2"
      >
        <LogOut className="w-4 h-4" />
      </button>
    </div>
  );
};
