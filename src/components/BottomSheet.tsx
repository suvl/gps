'use client';

import React, { useState, useRef } from 'react';
import { 
  Activity, 
  Route, 
  Zap, 
  ChevronUp, 
  ChevronsDown,
  Minimize2,
  Maximize2
} from 'lucide-react';
import { CarTelemetry, DriveSummary, ChargeSummary } from '@/lib/types';
import { Translations } from '@/lib/i18n';
import { TelemetryCard } from './TelemetryCard';
import { NavigationCard } from './NavigationCard';
import { DrivesList } from './DrivesList';
import { ChargesList } from './ChargesList';

type SheetState = 'collapsed' | 'half' | 'full';
type TabType = 'live' | 'drives' | 'charges';

interface BottomSheetProps {
  telemetry: CarTelemetry | null;
  drives: DriveSummary[];
  charges: ChargeSummary[];
  historyLoading: boolean;
  selectedDriveId: number | null;
  onSelectDrive: (driveId: number) => void;
  onRefreshHistory: () => void;
  t: Translations;
}

export const BottomSheet: React.FC<BottomSheetProps> = ({
  telemetry,
  drives,
  charges,
  historyLoading,
  selectedDriveId,
  onSelectDrive,
  onRefreshHistory,
  t,
}) => {
  // Default to collapsed
  const [sheetState, setSheetState] = useState<SheetState>('collapsed');
  const [activeTab, setActiveTab] = useState<TabType>('live');
  const [isDragging, setIsDragging] = useState(false);

  // Gesture tracking refs
  const touchStartY = useRef<number | null>(null);
  const touchStartTime = useRef<number>(0);
  const currentDeltaY = useRef<number>(0);

  const handleTouchStart = (e: React.TouchEvent | React.PointerEvent) => {
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    touchStartY.current = clientY;
    touchStartTime.current = Date.now();
    currentDeltaY.current = 0;
    setIsDragging(true);
  };

  const handleTouchMove = (e: React.TouchEvent | React.PointerEvent) => {
    if (touchStartY.current === null) return;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    currentDeltaY.current = clientY - touchStartY.current;
  };

  const handleTouchEnd = () => {
    if (touchStartY.current === null) {
      setIsDragging(false);
      return;
    }

    const deltaY = currentDeltaY.current;
    const duration = Date.now() - touchStartTime.current;
    const velocity = Math.abs(deltaY) / Math.max(1, duration);

    // Reset touch refs
    touchStartY.current = null;
    setIsDragging(false);

    // 1. If it was a quick tap (< 300ms and small displacement < 10px) -> Toggle
    if (Math.abs(deltaY) < 10 && duration < 300) {
      setSheetState((prev) => (prev === 'collapsed' ? 'half' : 'collapsed'));
      return;
    }

    // 2. Swiping Up (negative deltaY)
    if (deltaY < -35 || (velocity > 0.5 && deltaY < -15)) {
      if (sheetState === 'collapsed') {
        setSheetState('half');
      } else if (sheetState === 'half') {
        setSheetState('full');
      }
      return;
    }

    // 3. Swiping Down (positive deltaY)
    if (deltaY > 35 || (velocity > 0.5 && deltaY > 15)) {
      if (sheetState === 'full') {
        setSheetState('half');
      } else {
        setSheetState('collapsed');
      }
      return;
    }
  };

  const handleCollapse = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSheetState('collapsed');
  };

  const handleExpand = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (sheetState === 'collapsed') setSheetState('half');
    else if (sheetState === 'half') setSheetState('full');
  };

  const handleToggleHalfFull = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSheetState((prev) => (prev === 'full' ? 'half' : 'full'));
  };

  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
    if (sheetState === 'collapsed') {
      setSheetState('half');
    }
    if (tab === 'drives' || tab === 'charges') {
      onRefreshHistory();
    }
  };

  const getHeightClass = () => {
    switch (sheetState) {
      case 'collapsed':
        return 'h-20 sm:h-22';
      case 'half':
        return 'h-[50vh] sm:h-[55vh]';
      case 'full':
        return 'h-[85vh] sm:h-[88vh]';
    }
  };

  if (!telemetry) {
    return (
      <div className="fixed bottom-0 inset-x-0 z-40 bg-[var(--card-bg)] border-t border-[var(--card-border)] p-4 rounded-t-[32px] text-center text-slate-400 text-xs shadow-2xl backdrop-blur-2xl">
        <div className="w-10 h-1.5 bg-slate-500/50 rounded-full mx-auto mb-3" />
        {t.connectingTelemetry}
      </div>
    );
  }

  const isDriving = telemetry.state === 'driving';
  const isCharging = telemetry.state === 'charging' || (telemetry.chargerPower > 0);

  // State translation
  let stateLabel = t.parked;
  if (telemetry.state === 'driving') stateLabel = t.driving;
  else if (telemetry.state === 'charging') stateLabel = t.charging;
  else if (telemetry.state === 'asleep') stateLabel = t.asleep;
  else if (telemetry.state === 'online') stateLabel = t.online;
  else if (telemetry.state === 'offline') stateLabel = t.offline;

  return (
    <div
      className={`fixed bottom-0 inset-x-0 z-40 bg-[var(--card-bg)] backdrop-blur-2xl border-t border-[var(--card-border)] rounded-t-[32px] sm:rounded-t-[36px] shadow-2xl transition-all duration-300 ease-out flex flex-col ${getHeightClass()} max-w-2xl mx-auto`}
    >
      {/* Drag Handle & Header Bar with Touch & Pointer Drag Listeners */}
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onPointerDown={handleTouchStart}
        onPointerMove={handleTouchMove}
        onPointerUp={handleTouchEnd}
        style={{ touchAction: 'none' }}
        className="w-full pt-3 pb-2 px-5 flex flex-col items-center cursor-grab active:cursor-grabbing select-none flex-shrink-0"
      >
        {/* Visual Drag Handle Bar — with expanded touch zone */}
        <div className="py-1 px-4 flex items-center justify-center -mt-1 mb-1.5">
          <div className={`w-14 h-1.5 rounded-full transition-all duration-200 ${
            isDragging 
              ? 'bg-emerald-500 w-16 scale-110 shadow-md shadow-emerald-500/40' 
              : 'bg-slate-400/80 dark:bg-slate-600/90 hover:bg-emerald-400'
          }`} />
        </div>

        {/* Collapsed / Header Summary Bar */}
        <div className="w-full flex items-center justify-between pointer-events-auto">
          <div className="flex items-center gap-2.5">
            <div className={`w-3 h-3 rounded-full flex-shrink-0 ${
              isDriving ? 'bg-emerald-400 animate-ping' : isCharging ? 'bg-cyan-400 animate-pulse' : 'bg-slate-400 dark:bg-slate-500'
            }`} />
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold text-[var(--text-primary)] leading-tight truncate">
                {telemetry.name || 'Tesla'}
              </h2>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-bold tracking-wider">
                {telemetry.model} &bull; {stateLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Battery SoC & Range Pill */}
            <div className="flex items-center gap-2 bg-[var(--card-sub)] border border-[var(--card-sub-border)] px-3 py-1 rounded-2xl">
              <span className="text-xs font-black text-emerald-500 dark:text-emerald-400">
                {telemetry.batteryLevel}%
              </span>
              <span className="text-slate-400 dark:text-slate-600 text-xs">|</span>
              <span className="text-xs font-extrabold text-[var(--text-primary)]">
                {telemetry.estBatteryRangeKm || telemetry.ratedBatteryRangeKm} km
              </span>
            </div>

            {/* Action Buttons */}
            {sheetState === 'collapsed' ? (
              <button
                type="button"
                onClick={handleExpand}
                title="Expand menu"
                className="w-8 h-8 rounded-full bg-[var(--card-sub)] hover:bg-emerald-500/20 text-slate-600 dark:text-slate-300 hover:text-emerald-400 flex items-center justify-center transition-all"
              >
                <ChevronUp className="w-5 h-5" />
              </button>
            ) : (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleToggleHalfFull}
                  title={sheetState === 'full' ? 'Half height' : 'Full height'}
                  className="w-8 h-8 rounded-full bg-[var(--card-sub)] hover:bg-slate-700/30 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-all"
                >
                  {sheetState === 'full' ? (
                    <Minimize2 className="w-4 h-4" />
                  ) : (
                    <Maximize2 className="w-4 h-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleCollapse}
                  title="Collapse menu"
                  className="w-8 h-8 rounded-full bg-[var(--card-sub)] hover:bg-emerald-500/20 text-slate-600 dark:text-slate-300 hover:text-emerald-400 flex items-center justify-center transition-all"
                >
                  <ChevronsDown className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tabs Navigation (Visible in Half & Full mode) */}
      {sheetState !== 'collapsed' && (
        <div className="flex items-center justify-around px-3 sm:px-5 py-2 border-b border-[var(--card-border)] flex-shrink-0 gap-1.5">
          <button
            type="button"
            onClick={() => handleTabChange('live')}
            className={`flex items-center justify-center gap-1 sm:gap-1.5 py-1.5 px-2.5 sm:px-3.5 rounded-2xl text-[11px] sm:text-xs font-bold transition-all whitespace-nowrap flex-1 max-w-[130px] ${
              activeTab === 'live'
                ? 'bg-emerald-500/15 text-emerald-500 dark:text-emerald-400 border border-emerald-500/30'
                : 'text-slate-500 dark:text-slate-400 hover:text-[var(--text-primary)]'
            }`}
          >
            <Activity className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0" />
            <span className="truncate">{t.cockpit}</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('drives')}
            className={`flex items-center justify-center gap-1 sm:gap-1.5 py-1.5 px-2.5 sm:px-3.5 rounded-2xl text-[11px] sm:text-xs font-bold transition-all whitespace-nowrap flex-1 max-w-[140px] ${
              activeTab === 'drives'
                ? 'bg-emerald-500/15 text-emerald-500 dark:text-emerald-400 border border-emerald-500/30'
                : 'text-slate-500 dark:text-slate-400 hover:text-[var(--text-primary)]'
            }`}
          >
            <Route className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0" />
            <span className="truncate">{t.drives}</span>
            {drives.length > 0 && (
              <span className="text-[10px] opacity-75 font-semibold">({drives.length})</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('charges')}
            className={`flex items-center justify-center gap-1 sm:gap-1.5 py-1.5 px-2.5 sm:px-3.5 rounded-2xl text-[11px] sm:text-xs font-bold transition-all whitespace-nowrap flex-1 max-w-[140px] ${
              activeTab === 'charges'
                ? 'bg-emerald-500/15 text-emerald-500 dark:text-emerald-400 border border-emerald-500/30'
                : 'text-slate-500 dark:text-slate-400 hover:text-[var(--text-primary)]'
            }`}
          >
            <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0" />
            <span className="truncate">{t.charges}</span>
            {charges.length > 0 && (
              <span className="text-[10px] opacity-75 font-semibold">({charges.length})</span>
            )}
          </button>
        </div>
      )}

      {/* Scrollable Content Container */}
      {sheetState !== 'collapsed' && (
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 overscroll-contain">
          {activeTab === 'live' && (
            <>
              <NavigationCard telemetry={telemetry} t={t} />
              <TelemetryCard telemetry={telemetry} t={t} />
            </>
          )}

          {activeTab === 'drives' && (
            <DrivesList
              drives={drives}
              loading={historyLoading}
              selectedDriveId={selectedDriveId}
              onSelectDrive={onSelectDrive}
              t={t}
            />
          )}

          {activeTab === 'charges' && (
            <ChargesList charges={charges} loading={historyLoading} t={t} />
          )}
        </div>
      )}
    </div>
  );
};
