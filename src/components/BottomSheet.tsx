'use client';

import React, { useState } from 'react';
import { 
  Car, 
  Activity, 
  Route, 
  Zap, 
  ChevronUp, 
  ChevronDown, 
  Battery, 
  Lock, 
  Unlock 
} from 'lucide-react';
import { CarTelemetry, DriveSummary, ChargeSummary } from '@/lib/types';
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
}

export const BottomSheet: React.FC<BottomSheetProps> = ({
  telemetry,
  drives,
  charges,
  historyLoading,
  selectedDriveId,
  onSelectDrive,
  onRefreshHistory,
}) => {
  const [sheetState, setSheetState] = useState<SheetState>('half');
  const [activeTab, setActiveTab] = useState<TabType>('live');

  const toggleSheet = () => {
    if (sheetState === 'collapsed') setSheetState('half');
    else if (sheetState === 'half') setSheetState('full');
    else setSheetState('collapsed');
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
        return 'h-24';
      case 'half':
        return 'h-[55vh] md:h-[60vh]';
      case 'full':
        return 'h-[88vh]';
    }
  };

  if (!telemetry) {
    return (
      <div className="fixed bottom-0 inset-x-0 z-40 bg-electro-card border-t border-electro-cardBorder p-6 rounded-t-[32px] text-center text-slate-400 text-xs">
        <div className="w-10 h-1 bg-slate-700 rounded-full mx-auto mb-4" />
        Connecting to vehicle telemetry...
      </div>
    );
  }

  const isDriving = telemetry.state === 'driving';
  const isCharging = telemetry.state === 'charging' || (telemetry.chargerPower > 0);

  return (
    <div
      className={`fixed bottom-0 inset-x-0 z-40 bg-electro-card/95 backdrop-blur-2xl border-t border-slate-700/60 rounded-t-[36px] shadow-2xl transition-all duration-300 ease-out flex flex-col ${getHeightClass()}`}
    >
      {/* Drag & Header Bar */}
      <div
        onClick={toggleSheet}
        className="w-full pt-3 pb-2 px-6 flex flex-col items-center cursor-pointer select-none flex-shrink-0"
      >
        <div className="w-12 h-1.5 bg-slate-600/80 rounded-full mb-3" />

        {/* Collapsed / Mini Bar Overview */}
        <div className="w-full flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-3 h-3 rounded-full ${
              isDriving ? 'bg-electro-accent animate-ping' : isCharging ? 'bg-cyan-400 animate-pulse' : 'bg-slate-500'
            }`} />
            <div>
              <h2 className="text-sm font-extrabold text-white leading-tight">
                {telemetry.name || 'Tesla'}
              </h2>
              <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">
                {telemetry.model} &bull; {telemetry.state}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Battery SoC & Range Pill */}
            <div className="flex items-center gap-2 bg-slate-900/80 border border-slate-800 px-3 py-1.5 rounded-2xl">
              <span className="text-xs font-black text-electro-accent">{telemetry.batteryLevel}%</span>
              <span className="text-slate-600 text-xs">|</span>
              <span className="text-xs font-extrabold text-white">
                {telemetry.estBatteryRangeKm || telemetry.ratedBatteryRangeKm} km
              </span>
            </div>

            {/* Expand / Collapse Icon */}
            <button type="button" className="text-slate-400 hover:text-white p-1">
              {sheetState === 'full' ? (
                <ChevronDown className="w-5 h-5" />
              ) : (
                <ChevronUp className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Tabs Navigation (Visible in Half & Full mode) */}
      {sheetState !== 'collapsed' && (
        <div className="flex items-center justify-around px-6 py-2 border-b border-slate-800/80 flex-shrink-0">
          <button
            type="button"
            onClick={() => handleTabChange('live')}
            className={`flex items-center gap-2 py-2 px-4 rounded-2xl text-xs font-bold transition-all ${
              activeTab === 'live'
                ? 'bg-electro-accent/15 text-electro-accent border border-electro-accent/30'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Cockpit</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('drives')}
            className={`flex items-center gap-2 py-2 px-4 rounded-2xl text-xs font-bold transition-all ${
              activeTab === 'drives'
                ? 'bg-electro-accent/15 text-electro-accent border border-electro-accent/30'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Route className="w-4 h-4" />
            <span>Drives ({drives.length})</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('charges')}
            className={`flex items-center gap-2 py-2 px-4 rounded-2xl text-xs font-bold transition-all ${
              activeTab === 'charges'
                ? 'bg-electro-accent/15 text-electro-accent border border-electro-accent/30'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Zap className="w-4 h-4" />
            <span>Charges ({charges.length})</span>
          </button>
        </div>
      )}

      {/* Scrollable Content Container */}
      {sheetState !== 'collapsed' && (
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 overscroll-contain">
          {activeTab === 'live' && (
            <>
              <NavigationCard telemetry={telemetry} />
              <TelemetryCard telemetry={telemetry} />
            </>
          )}

          {activeTab === 'drives' && (
            <DrivesList
              drives={drives}
              loading={historyLoading}
              selectedDriveId={selectedDriveId}
              onSelectDrive={onSelectDrive}
            />
          )}

          {activeTab === 'charges' && (
            <ChargesList charges={charges} loading={historyLoading} />
          )}
        </div>
      )}
    </div>
  );
};
