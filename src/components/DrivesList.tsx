'use client';

import React from 'react';
import { Route, Clock, Zap, ChevronRight, Gauge } from 'lucide-react';
import { DriveSummary } from '@/lib/types';
import { Translations } from '@/lib/i18n';

interface DrivesListProps {
  drives: DriveSummary[];
  loading: boolean;
  selectedDriveId: number | null;
  onSelectDrive: (driveId: number) => void;
  t: Translations;
}

export const DrivesList: React.FC<DrivesListProps> = ({
  drives,
  loading,
  selectedDriveId,
  onSelectDrive,
  t,
}) => {
  if (loading) {
    return (
      <div className="space-y-3 py-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-28 bg-[var(--card-sub)] rounded-3xl animate-pulse" />
        ))}
      </div>
    );
  }

  if (drives.length === 0) {
    return (
      <div className="text-center py-10 text-slate-400 text-xs">
        {t.noDrives}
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
                ? 'bg-emerald-500/10 dark:bg-emerald-950/40 border-emerald-500 shadow-md'
                : 'bg-[var(--card-sub)] border-[var(--card-sub-border)] hover:border-slate-400 dark:hover:border-slate-600'
            }`}
          >
            {/* Header info */}
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[var(--text-primary)]">{dateFormatted}</span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">{timeFormatted}</span>
              </div>
              <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-black text-sm">
                <span>{drive.distanceKm} km</span>
                <ChevronRight className={`w-4 h-4 transition-transform ${isSelected ? 'rotate-90 text-emerald-500' : 'text-slate-400'}`} />
              </div>
            </div>

            {/* Origin -> Destination Addresses */}
            <div className="space-y-1 my-2.5">
              <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                <div className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0" />
                <span className="truncate">{drive.startAddress}</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                <div className="w-2 h-2 rounded-full bg-cyan-500 flex-shrink-0" />
                <span className="truncate">{drive.endAddress}</span>
              </div>
            </div>

            {/* Metrics Chips */}
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-[var(--card-sub-border)]">
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                <span>{drive.durationMin} {t.mins}</span>
              </span>
              <span className="flex items-center gap-1">
                <Gauge className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                {drive.speedAvg !== null && drive.speedAvg !== undefined ? (
                  <span>
                    {t.avg} <span className="font-bold text-[var(--text-primary)]">{drive.speedAvg}</span> / {t.max} <span className="font-bold text-[var(--text-primary)]">{drive.speedMax}</span> km/h
                  </span>
                ) : (
                  <span>
                    {t.max} <span className="font-bold text-[var(--text-primary)]">{drive.speedMax}</span> km/h
                  </span>
                )}
              </span>
              {drive.efficiencyWhPerKm && (
                <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                  <Zap className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>{drive.efficiencyWhPerKm} Wh/km</span>
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
