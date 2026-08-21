'use client';

import React from 'react';
import { Route, Clock, Zap, MapPin, ChevronRight, Gauge } from 'lucide-react';
import { DriveSummary } from '@/lib/types';

interface DrivesListProps {
  drives: DriveSummary[];
  loading: boolean;
  selectedDriveId: number | null;
  onSelectDrive: (driveId: number) => void;
}

export const DrivesList: React.FC<DrivesListProps> = ({
  drives,
  loading,
  selectedDriveId,
  onSelectDrive,
}) => {
  if (loading) {
    return (
      <div className="space-y-3 py-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-28 bg-slate-800/40 rounded-3xl animate-pulse" />
        ))}
      </div>
    );
  }

  if (drives.length === 0) {
    return (
      <div className="text-center py-10 text-slate-400 text-xs">
        No recent drives recorded yet.
      </div>
    );
  }

  return (
    <div className="space-y-3 pb-6">
      {drives.map((drive) => {
        const isSelected = selectedDriveId === drive.id;
        const startDate = new Date(drive.startDate);
        const timeFormatted = startDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const dateFormatted = startDate.toLocaleDateString([], { month: 'short', day: 'numeric' });

        return (
          <div
            key={drive.id}
            onClick={() => onSelectDrive(drive.id)}
            className={`p-4 rounded-3xl border transition-all cursor-pointer relative overflow-hidden ${
              isSelected
                ? 'bg-emerald-950/40 border-electro-accent shadow-lg shadow-electro-accent/10'
                : 'bg-slate-900/70 border-slate-800/80 hover:border-slate-700'
            }`}
          >
            {/* Header info */}
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-white">{dateFormatted}</span>
                <span className="text-[10px] text-slate-400 font-medium">{timeFormatted}</span>
              </div>
              <div className="flex items-center gap-1.5 text-electro-accent font-black text-sm">
                <span>{drive.distanceKm} km</span>
                <ChevronRight className={`w-4 h-4 transition-transform ${isSelected ? 'rotate-90 text-electro-accent' : 'text-slate-500'}`} />
              </div>
            </div>

            {/* Origin -> Destination Addresses */}
            <div className="space-y-1 my-2.5">
              <div className="flex items-center gap-2 text-xs text-slate-300">
                <div className="w-2 h-2 rounded-full bg-emerald-400 flex-shrink-0" />
                <span className="truncate">{drive.startAddress}</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-300">
                <div className="w-2 h-2 rounded-full bg-cyan-400 flex-shrink-0" />
                <span className="truncate">{drive.endAddress}</span>
              </div>
            </div>

            {/* Metrics Chips */}
            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-800">
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-slate-500" />
                {drive.durationMin} mins
              </span>
              <span className="flex items-center gap-1">
                <Gauge className="w-3.5 h-3.5 text-slate-500" />
                max {drive.speedMax} km/h
              </span>
              {drive.efficiencyWhPerKm && (
                <span className="flex items-center gap-1 text-emerald-400 font-medium">
                  <Zap className="w-3.5 h-3.5" />
                  {drive.efficiencyWhPerKm} Wh/km
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
