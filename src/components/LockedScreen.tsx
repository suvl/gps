'use client';

import React from 'react';
import { LogOut } from 'lucide-react';
import { Translations } from '@/lib/i18n';

interface LockedScreenProps {
  onLogout: () => void;
  t: Translations;
}

export const LockedScreen: React.FC<LockedScreenProps> = ({ onLogout, t }) => {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[var(--bg-page)] text-[var(--text-primary)] p-6 select-none">
      <div className="flex flex-col items-center text-center max-w-sm">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight mb-6">
          {t.siteLockedMessage}
        </h1>

        <button
          type="button"
          onClick={onLogout}
          className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[var(--card-bg)] hover:bg-[var(--card-sub)] active:scale-95 border border-[var(--card-border)] text-sm font-medium text-slate-400 hover:text-red-400 transition-all shadow-lg"
        >
          <LogOut className="w-4 h-4" />
          <span>{t.logout}</span>
        </button>
      </div>
    </div>
  );
};
