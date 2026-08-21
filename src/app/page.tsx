'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { CarTelemetry, DriveSummary, ChargeSummary, DriveRoutePoint } from '@/lib/types';
import { Language, TRANSLATIONS } from '@/lib/i18n';
import { AuthModal } from '@/components/AuthModal';
import { MapView } from '@/components/MapView';
import { QuickControls } from '@/components/QuickControls';
import { BottomSheet } from '@/components/BottomSheet';

export default function Home() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [telemetry, setTelemetry] = useState<CarTelemetry | null>(null);
  const [drives, setDrives] = useState<DriveSummary[]>([]);
  const [charges, setCharges] = useState<ChargeSummary[]>([]);
  const [historyLoading, setHistoryLoading] = useState<boolean>(false);
  
  const [selectedDriveId, setSelectedDriveId] = useState<number | null>(null);
  const [selectedDrivePoints, setSelectedDrivePoints] = useState<DriveRoutePoint[] | null>(null);

  // Default to 2D view and system theme
  const [pitch3D, setPitch3D] = useState<boolean>(false);
  const [followCar, setFollowCar] = useState<boolean>(true);
  const [mapStyleKey, setMapStyleKey] = useState<string>('dark');
  
  // Default language: Portuguese (pt-PT) with optional English (en-UK)
  const [lang, setLang] = useState<Language>('pt');

  const sseRef = useRef<EventSource | null>(null);

  const t = TRANSLATIONS[lang];

  // Initialize System Theme & Language
  useEffect(() => {
    // 1. Language preference
    const savedLang = localStorage.getItem('car_track_lang') as Language;
    if (savedLang === 'en' || savedLang === 'pt') {
      setLang(savedLang);
    }

    // 2. System theme preference
    const isDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const initialTheme = isDark ? 'dark' : 'light';
    setMapStyleKey(initialTheme);
    document.documentElement.className = initialTheme;

    // Listen for system theme changes
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleThemeChange = (e: MediaQueryListEvent) => {
      const newTheme = e.matches ? 'dark' : 'light';
      setMapStyleKey(newTheme);
      document.documentElement.className = newTheme;
    };
    mediaQuery.addEventListener('change', handleThemeChange);

    return () => mediaQuery.removeEventListener('change', handleThemeChange);
  }, []);

  const handleToggleLanguage = () => {
    const nextLang: Language = lang === 'pt' ? 'en' : 'pt';
    setLang(nextLang);
    localStorage.setItem('car_track_lang', nextLang);
  };

  // Check auth session
  const checkAuth = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/check');
      const data = await res.json();
      setIsAuthenticated(data.authenticated);
    } catch {
      setIsAuthenticated(false);
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  // Load history data (drives & charges)
  const fetchHistory = useCallback(async () => {
    if (!isAuthenticated) return;
    setHistoryLoading(true);
    try {
      const res = await fetch('/api/car/history');
      if (res.ok) {
        const data = await res.json();
        setDrives(data.drives || []);
        setCharges(data.charges || []);
      }
    } catch (e) {
      console.error('Error fetching car history:', e);
    } finally {
      setHistoryLoading(false);
    }
  }, [isAuthenticated]);

  // Connect to SSE stream
  useEffect(() => {
    if (!isAuthenticated) {
      if (sseRef.current) {
        sseRef.current.close();
        sseRef.current = null;
      }
      return;
    }

    fetchHistory();

    const connectSSE = () => {
      if (sseRef.current) {
        sseRef.current.close();
      }

      const eventSource = new EventSource('/api/car/live');
      sseRef.current = eventSource;

      eventSource.onmessage = (e) => {
        try {
          const data: CarTelemetry = JSON.parse(e.data);
          setTelemetry(data);
        } catch (err) {
          console.error('Error parsing SSE data:', err);
        }
      };

      eventSource.onerror = () => {
        console.warn('SSE disconnected, reconnecting in 5s...');
        eventSource.close();
        setTimeout(connectSSE, 5000);
      };
    };

    connectSSE();

    return () => {
      if (sseRef.current) {
        sseRef.current.close();
        sseRef.current = null;
      }
    };
  }, [isAuthenticated, fetchHistory]);

  // Select and load drive route polyline
  const handleSelectDrive = async (driveId: number) => {
    if (selectedDriveId === driveId) {
      setSelectedDriveId(null);
      setSelectedDrivePoints(null);
      return;
    }

    setSelectedDriveId(driveId);
    setFollowCar(false);

    try {
      const res = await fetch(`/api/car/drive/${driveId}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedDrivePoints(data.points || []);
      }
    } catch (e) {
      console.error('Error fetching drive points:', e);
    }
  };

  const handleClearSelectedRoute = () => {
    setSelectedDriveId(null);
    setSelectedDrivePoints(null);
    setFollowCar(true);
  };

  // Cycle map styles
  const handleCycleMapStyle = () => {
    const styles = ['dark', 'light', 'satellite'];
    const nextIdx = (styles.indexOf(mapStyleKey) + 1) % styles.length;
    const nextStyle = styles[nextIdx];
    setMapStyleKey(nextStyle);
    if (nextStyle === 'light' || nextStyle === 'dark') {
      document.documentElement.className = nextStyle;
    }
  };

  // Logout handler
  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      setIsAuthenticated(false);
      setTelemetry(null);
    } catch (e) {
      console.error('Logout error:', e);
    }
  };

  if (isAuthenticated === null) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[var(--bg-page)] text-emerald-500">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-bold uppercase tracking-widest text-slate-400">{t.connectingTelemetry}</span>
        </div>
      </div>
    );
  }

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[var(--bg-page)]">
      {/* Auth Screen Modal */}
      {!isAuthenticated && <AuthModal onSuccess={() => setIsAuthenticated(true)} t={t} />}

      {/* Main Fullscreen Map */}
      <MapView
        telemetry={telemetry}
        selectedDrivePoints={selectedDrivePoints}
        mapStyleKey={mapStyleKey}
        followCar={followCar}
        pitch3D={pitch3D}
        onCarClick={() => setFollowCar(true)}
        t={t}
      />

      {/* Floating Quick Controls on top-right */}
      {isAuthenticated && (
        <QuickControls
          followCar={followCar}
          onToggleFollowCar={() => setFollowCar((prev) => !prev)}
          pitch3D={pitch3D}
          onTogglePitch3D={() => setPitch3D((prev) => !prev)}
          onRecenter={() => setFollowCar(true)}
          mapStyleKey={mapStyleKey}
          onCycleMapStyle={handleCycleMapStyle}
          hasSelectedRoute={!!selectedDrivePoints}
          onClearSelectedRoute={handleClearSelectedRoute}
          onLogout={handleLogout}
          lang={lang}
          onToggleLanguage={handleToggleLanguage}
          t={t}
        />
      )}

      {/* Mobile-First Expandable Bottom Sheet */}
      {isAuthenticated && (
        <BottomSheet
          telemetry={telemetry}
          drives={drives}
          charges={charges}
          historyLoading={historyLoading}
          selectedDriveId={selectedDriveId}
          onSelectDrive={handleSelectDrive}
          onRefreshHistory={fetchHistory}
          t={t}
        />
      )}
    </main>
  );
}
