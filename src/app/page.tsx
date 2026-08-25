'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { CarTelemetry, DriveSummary, ChargeSummary, DriveRoutePoint, OrientationMode } from '@/lib/types';
import { Language, TRANSLATIONS } from '@/lib/i18n';
import { AuthModal } from '@/components/AuthModal';
import { LockedScreen } from '@/components/LockedScreen';
import { MapView } from '@/components/MapView';
import { QuickControls } from '@/components/QuickControls';
import { BottomSheet } from '@/components/BottomSheet';
import { LiveViewersWidget } from '@/components/LiveViewersWidget';
import { VehicleStatusWidget } from '@/components/VehicleStatusWidget';
import { X, Route as RouteIcon } from 'lucide-react';

export default function Home() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [userRole, setUserRole] = useState<'master' | 'normal' | null>(null);
  const [portalLocked, setPortalLocked] = useState<boolean>(true);
  const [telemetry, setTelemetry] = useState<CarTelemetry | null>(null);
  const [drives, setDrives] = useState<DriveSummary[]>([]);
  const [charges, setCharges] = useState<ChargeSummary[]>([]);
  const [historyLoading, setHistoryLoading] = useState<boolean>(false);
  
  const [selectedDriveId, setSelectedDriveId] = useState<number | null>(null);
  const [selectedDrivePoints, setSelectedDrivePoints] = useState<DriveRoutePoint[] | null>(null);

  const [followCar, setFollowCar] = useState<boolean>(true);
  const [orientationMode, setOrientationMode] = useState<OrientationMode>('north');
  const [mapBearing, setMapBearing] = useState<number>(0);
  const [mapStyleKey, setMapStyleKey] = useState<string>('dark');
  
  // Default language: Portuguese (pt-PT) with optional English (en-UK)
  const [lang, setLang] = useState<Language>('pt');

  const sseRef = useRef<EventSource | null>(null);
  const selectedDrivePointsRef = useRef<DriveRoutePoint[] | null>(selectedDrivePoints);
  selectedDrivePointsRef.current = selectedDrivePoints;
  const autoResumeFollowTimerRef = useRef<NodeJS.Timeout | null>(null);

  const t = TRANSLATIONS[lang];

  // Initialize System Theme, Language & Orientation Mode
  useEffect(() => {
    // 1. Language preference
    const savedLang = localStorage.getItem('car_track_lang') as Language;
    if (savedLang === 'en' || savedLang === 'pt') {
      setLang(savedLang);
    }

    // 2. Orientation preference
    const savedOrientation = localStorage.getItem('car_track_orientation_mode') as OrientationMode;
    if (savedOrientation === 'north' || savedOrientation === 'car') {
      setOrientationMode(savedOrientation);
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
      setUserRole(data.role || null);
      if (data.portalLocked !== undefined) {
        setPortalLocked(data.portalLocked);
      }
    } catch {
      setIsAuthenticated(false);
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  const handleAuthSuccess = (authData?: { role?: 'master' | 'normal' | null; portalLocked?: boolean }) => {
    setIsAuthenticated(true);
    if (authData?.role) setUserRole(authData.role);
    if (authData?.portalLocked !== undefined) setPortalLocked(authData.portalLocked);
  };

  // Load history data (drives & charges)
  const fetchHistory = useCallback(async () => {
    if (!isAuthenticated) return;
    // Do not fetch history if normal user and portal is locked
    if (userRole === 'normal' && portalLocked) return;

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
  }, [isAuthenticated, userRole, portalLocked]);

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
          const data = JSON.parse(e.data);
          if (data.portalLocked !== undefined) {
            setPortalLocked(data.portalLocked);
          }
          if (data.latitude !== undefined && data.longitude !== undefined) {
            setTelemetry(data as CarTelemetry);
          }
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

  // Clean up auto-resume timer on unmount
  useEffect(() => {
    return () => {
      if (autoResumeFollowTimerRef.current) {
        clearTimeout(autoResumeFollowTimerRef.current);
      }
    };
  }, []);

  // Handle manual map interaction (drag, pinch, wheel) with 30-second inactivity auto-resume
  const handleManualMapMove = useCallback(() => {
    // If a historical route is active, don't auto-resume car tracking
    if (selectedDrivePointsRef.current && selectedDrivePointsRef.current.length > 0) {
      return;
    }

    // Temporarily disable tracking
    setFollowCar(false);

    // Reset 30s inactivity countdown
    if (autoResumeFollowTimerRef.current) {
      clearTimeout(autoResumeFollowTimerRef.current);
    }

    autoResumeFollowTimerRef.current = setTimeout(() => {
      // Resume tracking if not viewing a historical route
      if (!selectedDrivePointsRef.current || selectedDrivePointsRef.current.length === 0) {
        setFollowCar(true);
      }
    }, 30000);
  }, []);

  // Select and load drive route polyline
  const handleSelectDrive = async (driveId: number) => {
    if (autoResumeFollowTimerRef.current) {
      clearTimeout(autoResumeFollowTimerRef.current);
      autoResumeFollowTimerRef.current = null;
    }

    if (selectedDriveId === driveId) {
      setSelectedDriveId(null);
      setSelectedDrivePoints(null);
      setFollowCar(true);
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
    if (autoResumeFollowTimerRef.current) {
      clearTimeout(autoResumeFollowTimerRef.current);
      autoResumeFollowTimerRef.current = null;
    }
    setSelectedDriveId(null);
    setSelectedDrivePoints(null);
    setFollowCar(true);
  };

  const handleToggleFollowCar = () => {
    if (followCar) {
      // Explicitly turned off -> cancel any pending auto-resume timer
      if (autoResumeFollowTimerRef.current) {
        clearTimeout(autoResumeFollowTimerRef.current);
        autoResumeFollowTimerRef.current = null;
      }
      setFollowCar(false);
    } else {
      // Explicitly turned on -> cancel timer, clear selected route, follow car
      if (autoResumeFollowTimerRef.current) {
        clearTimeout(autoResumeFollowTimerRef.current);
        autoResumeFollowTimerRef.current = null;
      }
      handleClearSelectedRoute();
      setFollowCar(true);
    }
  };

  const handleRecenter = () => {
    if (autoResumeFollowTimerRef.current) {
      clearTimeout(autoResumeFollowTimerRef.current);
      autoResumeFollowTimerRef.current = null;
    }
    handleClearSelectedRoute();
    setFollowCar(true);
  };

  // Toggle map orientation (North-Up vs Car-Heading-Up)
  const handleToggleOrientationMode = () => {
    const nextMode: OrientationMode = orientationMode === 'north' ? 'car' : 'north';
    setOrientationMode(nextMode);
    localStorage.setItem('car_track_orientation_mode', nextMode);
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
      setUserRole(null);
      setTelemetry(null);
    } catch (e) {
      console.error('Logout error:', e);
    }
  };

  // Toggle portal lock handler (master only)
  const handleTogglePortalLock = async () => {
    const nextLocked = !portalLocked;
    try {
      const res = await fetch('/api/auth/lock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locked: nextLocked }),
      });
      if (res.ok) {
        const data = await res.json();
        setPortalLocked(data.portalLocked);
      }
    } catch (err) {
      console.error('Failed to toggle portal lock:', err);
    }
  };

  const selectedDrive = drives.find((d) => d.id === selectedDriveId);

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
      {!isAuthenticated && <AuthModal onSuccess={handleAuthSuccess} t={t} />}

      {/* Full-screen Locked View for Normal PIN when portal is locked */}
      {isAuthenticated && userRole === 'normal' && portalLocked ? (
        <LockedScreen onLogout={handleLogout} t={t} />
      ) : (
        <>
          {/* Main Fullscreen Map */}
          <MapView
            telemetry={telemetry}
            selectedDrivePoints={selectedDrivePoints}
            mapStyleKey={mapStyleKey}
            followCar={followCar}
            orientationMode={orientationMode}
            onBearingChange={setMapBearing}
            onCarClick={handleRecenter}
            onManualMapMove={handleManualMapMove}
            t={t}
          />

          {/* Floating Top-Left Area: Live Viewers & Vehicle Status */}
          {isAuthenticated && (
            <div className="absolute top-4 left-4 z-30 flex flex-col items-start gap-2">
              <LiveViewersWidget count={telemetry?.activeViewers} t={t} />
              {telemetry && (
                <VehicleStatusWidget
                  telemetry={telemetry}
                  t={t}
                  onClick={handleRecenter}
                />
              )}
            </div>
          )}

          {/* Selected Drive Floating Banner */}
          {selectedDrive && (
            <div className="absolute top-24 left-4 right-16 sm:top-4 sm:left-1/2 sm:-translate-x-1/2 sm:right-auto z-30 bg-[var(--card-bg)] backdrop-blur-xl border border-emerald-500/50 shadow-2xl rounded-2xl px-4 py-2.5 flex items-center justify-between gap-3 max-w-md">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-500 flex items-center justify-center flex-shrink-0">
                  <RouteIcon className="w-4 h-4" />
                </div>
                <div className="min-w-0 text-xs">
                  <div className="font-extrabold text-[var(--text-primary)] truncate">
                    {selectedDrive.distanceKm} km &bull; {selectedDrive.durationMin} {t.mins}{selectedDrive.speedAvg ? ` • ${t.avg} ${selectedDrive.speedAvg} km/h` : ''}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                    {selectedDrive.startAddress} ➔ {selectedDrive.endAddress}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClearSelectedRoute}
                className="p-1.5 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 hover:text-red-400 flex-shrink-0 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Floating Quick Controls on top-right */}
          {isAuthenticated && (
            <QuickControls
              followCar={followCar}
              onToggleFollowCar={handleToggleFollowCar}
              orientationMode={orientationMode}
              onToggleOrientationMode={handleToggleOrientationMode}
              mapBearing={mapBearing}
              onRecenter={handleRecenter}
              mapStyleKey={mapStyleKey}
              onCycleMapStyle={handleCycleMapStyle}
              hasSelectedRoute={!!selectedDrivePoints}
              onClearSelectedRoute={handleClearSelectedRoute}
              onLogout={handleLogout}
              lang={lang}
              onToggleLanguage={handleToggleLanguage}
              role={userRole}
              portalLocked={portalLocked}
              onTogglePortalLock={handleTogglePortalLock}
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
        </>
      )}
    </main>
  );
}
