'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Map, Marker, AttributionControl } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { CarTelemetry, DriveRoutePoint, OrientationMode } from '@/lib/types';
import { Translations } from '@/lib/i18n';
import { MAP_STYLES } from '@/styles/map-styles';

/**
 * Calculates adaptive GPS navigation zoom based on vehicle speed.
 * - Parked / Stationary: Zoom 16.5 (detailed close-up)
 * - Low City Speeds (15-35 km/h): Zoom ~16.0 - 15.6
 * - Urban / Arterial (35-70 km/h): Zoom ~15.6 - 14.5
 * - Suburban / Highways (70-110 km/h): Zoom ~14.5 - 13.2
 * - High Speeds / Motorway (110-140+ km/h): Zoom ~13.2 - 12.0
 */
export function getSpeedAdaptiveZoom(speed: number | undefined | null, isDriving: boolean): number {
  if (!isDriving || !speed || speed <= 5) {
    return 16.5; // default parking & stopped zoom
  }
  if (speed <= 30) {
    return 16.5 - ((speed - 5) / 25) * 0.8;
  }
  if (speed <= 70) {
    return 15.7 - ((speed - 30) / 40) * 1.3;
  }
  if (speed <= 120) {
    return 14.4 - ((speed - 70) / 50) * 1.5;
  }
  return Math.max(11.5, 12.9 - ((speed - 120) / 60) * 0.9);
}

interface MapViewProps {
  telemetry: CarTelemetry | null;
  selectedDrivePoints: DriveRoutePoint[] | null;
  mapStyleKey: string;
  followCar: boolean;
  orientationMode: OrientationMode;
  onBearingChange?: (bearing: number) => void;
  onCarClick?: () => void;
  onManualMapMove?: () => void;
  t: Translations;
}

export const MapView: React.FC<MapViewProps> = ({
  telemetry,
  selectedDrivePoints,
  mapStyleKey,
  followCar,
  orientationMode,
  onBearingChange,
  onCarClick,
  onManualMapMove,
  t,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<Map | null>(null);

  // SVG Overlay refs for high-performance, crash-proof route polyline
  const routePathRef = useRef<SVGPathElement | null>(null);
  const casingPathRef = useRef<SVGPathElement | null>(null);

  // Coordinate pairs in [lng, lat] format
  const coordinatesRef = useRef<[number, number][]>([]);

  // Markers
  const carMarkerRef = useRef<Marker | null>(null);
  const carMarkerElRef = useRef<HTMLDivElement | null>(null);
  const startMarkerRef = useRef<Marker | null>(null);
  const endMarkerRef = useRef<Marker | null>(null);

  const [mapLoaded, setMapLoaded] = useState(false);

  // Store telemetry in a ref for zoom-based marker updates
  const telemetryRef = useRef<CarTelemetry | null>(telemetry);
  telemetryRef.current = telemetry;

  // Function to project GPS coordinates onto the SVG canvas
  const updateSvgPath = useCallback(() => {
    const map = mapRef.current;
    const coords = coordinatesRef.current;
    if (!map || !coords || coords.length === 0) {
      if (routePathRef.current) routePathRef.current.setAttribute('d', '');
      if (casingPathRef.current) casingPathRef.current.setAttribute('d', '');
      return;
    }

    let d = '';
    for (let i = 0; i < coords.length; i++) {
      const p = map.project(coords[i]);
      if (!isNaN(p.x) && !isNaN(p.y)) {
        d += (i === 0 ? 'M' : 'L') + (Math.round(p.x * 10) / 10) + ',' + (Math.round(p.y * 10) / 10) + ' ';
      }
    }

    if (routePathRef.current) routePathRef.current.setAttribute('d', d);
    if (casingPathRef.current) casingPathRef.current.setAttribute('d', d);
  }, []);

  // Update Route and Waypoints when selectedDrivePoints changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // 1. Remove previous waypoint markers
    if (startMarkerRef.current) {
      startMarkerRef.current.remove();
      startMarkerRef.current = null;
    }
    if (endMarkerRef.current) {
      endMarkerRef.current.remove();
      endMarkerRef.current = null;
    }

    // 2. Parse coordinates
    if (!selectedDrivePoints || selectedDrivePoints.length === 0) {
      coordinatesRef.current = [];
      updateSvgPath();
      return;
    }

    const validCoords: [number, number][] = [];
    for (const p of selectedDrivePoints) {
      const lng = Number(p.longitude);
      const lat = Number(p.latitude);
      if (!isNaN(lng) && !isNaN(lat) && (lng !== 0 || lat !== 0)) {
        validCoords.push([lng, lat]);
      }
    }

    coordinatesRef.current = validCoords;
    updateSvgPath();

    if (validCoords.length === 0) return;

    // 3. Create Waypoint A (Start) and B (Destination) with exact center anchor
    const startCoord = validCoords[0];
    const endCoord = validCoords[validCoords.length - 1];

    const startEl = document.createElement('div');
    startEl.className = 'w-7 h-7 rounded-full bg-emerald-500 text-slate-950 font-black text-xs flex items-center justify-center border-2 border-white shadow-2xl select-none pointer-events-none';
    startEl.innerText = 'A';
    startMarkerRef.current = new Marker({ element: startEl, anchor: 'center' }).setLngLat(startCoord).addTo(map);

    if (validCoords.length > 1) {
      const endEl = document.createElement('div');
      endEl.className = 'w-7 h-7 rounded-full bg-cyan-400 text-slate-950 font-black text-xs flex items-center justify-center border-2 border-white shadow-2xl select-none pointer-events-none';
      endEl.innerText = 'B';
      endMarkerRef.current = new Marker({ element: endEl, anchor: 'center' }).setLngLat(endCoord).addTo(map);
    }

    // 4. Smoothly fit bounds
    let minLng = Infinity, maxLng = -Infinity, minLat = Infinity, maxLat = -Infinity;
    for (const [lng, lat] of validCoords) {
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
    }

    if (minLng !== Infinity) {
      const spanLng = maxLng - minLng;
      const spanLat = maxLat - minLat;
      const padLng = spanLng < 0.003 ? 0.003 : spanLng * 0.12;
      const padLat = spanLat < 0.003 ? 0.003 : spanLat * 0.12;

      map.fitBounds(
        [
          [minLng - padLng, minLat - padLat],
          [maxLng + padLng, maxLat + padLat],
        ],
        {
          padding: { top: 90, bottom: 120, left: 60, right: 60 },
          maxZoom: 16,
          duration: 1000,
        }
      );
    }
  }, [selectedDrivePoints, updateSvgPath]);

  // Helper to render responsive vehicle marker locked to exact GPS coordinate
  const renderCarMarker = useCallback(() => {
    const map = mapRef.current;
    const telem = telemetryRef.current;
    const el = carMarkerElRef.current;
    if (!map || !telem || !el) return;

    const zoom = map.getZoom();
    const isDriving = telem.state === 'driving';
    const isCharging = telem.state === 'charging';
    const isAsleep = telem.state === 'asleep';

    // When zoomed out (zoom < 13): Replace with a precise single Blue Dot centered at (0, 0)
    if (zoom < 13) {
      const dotPulseColor = isCharging ? 'bg-cyan-400' : isDriving ? 'bg-emerald-400' : 'bg-blue-500';
      const dotCoreColor = isCharging ? 'bg-cyan-500' : isDriving ? 'bg-emerald-500' : 'bg-blue-600';

      el.innerHTML = `
        <div class="relative w-0 h-0 pointer-events-auto cursor-pointer group">
          <!-- Live pulsing radar wave centered at (0, 0) -->
          <div class="absolute w-8 h-8 -left-4 -top-4 rounded-full ${dotPulseColor} opacity-40 animate-ping pointer-events-none"></div>
          
          <!-- Outer glowing ring centered at (0, 0) -->
          <div class="absolute w-5 h-5 -left-2.5 -top-2.5 rounded-full bg-blue-500/25 border border-white/70 flex items-center justify-center shadow-lg backdrop-blur-sm transition-transform duration-200 group-hover:scale-125">
            <!-- Center location dot -->
            <div class="w-2.5 h-2.5 rounded-full ${dotCoreColor} border border-white shadow-md"></div>
          </div>
          
          <!-- Heading direction indicator pointer (if moving) centered at (0, 0) -->
          ${
            isDriving
              ? `
              <div class="absolute w-0 h-0 left-0 top-0 pointer-events-none" style="transform: rotate(${telem.heading || 0}deg);">
                <div class="absolute -top-4 -left-1 w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-b-[6px] border-b-emerald-400"></div>
              </div>`
              : ''
          }
        </div>
      `;
      return;
    }

    // When zoomed in (zoom >= 13): Render full detailed vehicle representation scaled proportionally around (0, 0)
    const scale = Math.max(0.65, Math.min(1.0, 0.65 + (zoom - 13) * 0.12));

    let glowColor = 'rgba(16, 185, 129, 0.4)';

    if (isCharging) {
      glowColor = 'rgba(6, 182, 212, 0.4)';
    } else if (isAsleep) {
      glowColor = 'rgba(100, 116, 139, 0.3)';
    } else if (!isDriving) {
      glowColor = 'rgba(245, 158, 11, 0.3)';
    }

    el.innerHTML = `
      <div class="relative w-0 h-0 pointer-events-auto cursor-pointer" style="transform: scale(${scale}); transform-origin: 0 0;">
        <!-- Live pulse ring centered at (0,0) -->
        <div class="absolute w-14 h-14 -left-7 -top-7 rounded-full animate-ping opacity-30 pointer-events-none" style="background-color: ${glowColor};"></div>
        
        <!-- Rotating Car Body container centered at (0,0) -->
        <div class="absolute w-12 h-12 -left-6 -top-6 flex items-center justify-center shadow-2xl transition-transform duration-300 pointer-events-none" style="transform: rotate(${telem.heading || 0}deg); transform-origin: center center;">
          <!-- Car body representation -->
          <div class="w-8 h-12 bg-slate-900 border-2 border-slate-300/80 rounded-xl shadow-lg flex flex-col items-center justify-between p-1 relative overflow-hidden">
            <div class="w-5 h-2 bg-slate-700/80 rounded-t-md"></div>
            <!-- Windshield -->
            <div class="w-6 h-3 bg-cyan-400/70 rounded-sm"></div>
            <!-- Roof -->
            <div class="w-5 h-2 bg-slate-800 rounded-sm"></div>
            <!-- Rear windshield -->
            <div class="w-6 h-2 bg-cyan-400/50 rounded-b-sm"></div>
            <!-- Headlights -->
            <div class="absolute -top-1 left-1 w-1.5 h-1.5 bg-yellow-200 rounded-full blur-[1px]"></div>
            <div class="absolute -top-1 right-1 w-1.5 h-1.5 bg-yellow-200 rounded-full blur-[1px]"></div>
          </div>
          
          <!-- Heading Pointer Arrow -->
          <div class="absolute -top-3 w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-b-[8px] border-b-emerald-400"></div>
        </div>
      </div>
    `;
  }, []);

  const onManualMapMoveRef = useRef(onManualMapMove);
  onManualMapMoveRef.current = onManualMapMove;

  const onBearingChangeRef = useRef(onBearingChange);
  onBearingChangeRef.current = onBearingChange;

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    const initialLng = telemetry?.longitude || -0.334194;
    const initialLat = telemetry?.latitude || 39.465017;
    const hasCoords = initialLng !== 0 && initialLat !== 0;
    const isDriving = telemetry?.state === 'driving' || (telemetry?.speed !== undefined && telemetry.speed > 0);
    const initialZoom = hasCoords ? getSpeedAdaptiveZoom(telemetry?.speed, isDriving) : 14;
    const initialBearing = orientationMode === 'car' ? (telemetry?.heading || 0) : 0;

    const map = new Map({
      container: mapContainerRef.current,
      style: (MAP_STYLES[mapStyleKey] || MAP_STYLES.dark).style,
      center: hasCoords ? [initialLng, initialLat] : [-0.334194, 39.465017],
      zoom: initialZoom,
      pitch: 0,
      bearing: initialBearing,
      attributionControl: false,
    });

    map.addControl(new AttributionControl({ compact: true }), 'bottom-right');

    const notifyBearing = () => {
      onBearingChangeRef.current?.(map.getBearing());
    };

    map.on('load', () => {
      setMapLoaded(true);
      updateSvgPath();
      renderCarMarker();
      notifyBearing();
    });

    // Sync SVG path and zoom-dependent car marker with map movement
    map.on('move', () => {
      updateSvgPath();
      notifyBearing();
    });
    map.on('zoom', () => {
      updateSvgPath();
      renderCarMarker();
    });
    map.on('rotate', () => {
      updateSvgPath();
      notifyBearing();
    });
    map.on('pitch', updateSvgPath);
    map.on('resize', updateSvgPath);

    // Detect user manual interaction (drag, pinch, wheel, rotate) to pause auto-follow
    const handleUserGesture = (e?: any) => {
      // Ignore programmatic movements where e.originalEvent is falsy
      if (e && e.originalEvent !== undefined && !e.originalEvent) {
        return;
      }
      onManualMapMoveRef.current?.();
    };

    map.on('dragstart', handleUserGesture);
    map.on('wheel', handleUserGesture);
    map.on('rotatestart', (e) => {
      if (e.originalEvent) handleUserGesture();
    });
    map.on('pitchstart', (e) => {
      if (e.originalEvent) handleUserGesture();
    });
    map.on('movestart', (e) => {
      if (e.originalEvent) handleUserGesture();
    });
    map.on('zoomstart', (e) => {
      if (e.originalEvent) handleUserGesture();
    });
    map.on('touchstart', (e) => {
      if ((e.points && e.points.length > 1) || (e.originalEvent?.touches && e.originalEvent.touches.length > 1)) {
        handleUserGesture();
      }
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Handle Style Changes
  useEffect(() => {
    if (!mapRef.current || !mapLoaded) return;
    const styleObj = (MAP_STYLES[mapStyleKey] || MAP_STYLES.dark).style;
    mapRef.current.setStyle(styleObj);
  }, [mapStyleKey, mapLoaded]);

  // Handle Orientation Mode changes (rotate map around current viewport center)
  const prevOrientationModeRef = useRef<OrientationMode>(orientationMode);
  useEffect(() => {
    if (!mapRef.current || !mapLoaded) return;
    if (prevOrientationModeRef.current !== orientationMode) {
      prevOrientationModeRef.current = orientationMode;
      if (orientationMode === 'north') {
        mapRef.current.easeTo({
          bearing: 0,
          duration: 800,
        });
      } else {
        const targetBearing = telemetryRef.current?.heading ?? 0;
        mapRef.current.easeTo({
          bearing: targetBearing,
          duration: 800,
        });
      }
    }
  }, [orientationMode, mapLoaded]);

  // Handle Vehicle Marker & Live Telemetry Updates
  useEffect(() => {
    if (!mapRef.current || !mapLoaded || !telemetry) return;
    if (!telemetry.latitude || !telemetry.longitude || (telemetry.latitude === 0 && telemetry.longitude === 0)) return;

    const lngLat: [number, number] = [telemetry.longitude, telemetry.latitude];

    // Create car marker DOM element if not exists with center anchor
    if (!carMarkerRef.current) {
      const el = document.createElement('div');
      el.className = 'car-marker-container relative w-0 h-0 cursor-pointer';
      el.onclick = () => onCarClick?.();

      const marker = new Marker({
        element: el,
        anchor: 'center',
        rotationAlignment: 'map',
        pitchAlignment: 'map',
      })
        .setLngLat(lngLat)
        .addTo(mapRef.current);

      carMarkerRef.current = marker;
      carMarkerElRef.current = el;
    } else {
      carMarkerRef.current.setLngLat(lngLat);
    }

    renderCarMarker();

    // Auto Follow Car with Speed-Adaptive GPS Navigation Zoom (only if no historical route is currently selected)
    if (followCar && (!selectedDrivePoints || selectedDrivePoints.length === 0)) {
      const isDriving = telemetry.state === 'driving' || (telemetry.speed !== undefined && telemetry.speed > 0);
      const targetZoom = getSpeedAdaptiveZoom(telemetry.speed, isDriving);
      const targetBearing =
        orientationMode === 'north'
          ? 0
          : isDriving && telemetry.heading !== undefined
          ? telemetry.heading
          : mapRef.current.getBearing();

      mapRef.current.easeTo({
        center: lngLat,
        bearing: targetBearing,
        zoom: targetZoom,
        duration: 1000,
      });
    }
  }, [telemetry, mapLoaded, followCar, orientationMode, selectedDrivePoints, onCarClick, renderCarMarker]);

  return (
    <div className="relative w-full h-full min-h-screen">
      {/* Map Container */}
      <div ref={mapContainerRef} className="w-full h-full min-h-screen" />

      {/* Hardware-Accelerated High-Performance SVG Route Overlay */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none z-10 overflow-hidden">
        {/* Dark casing outline */}
        <path
          ref={casingPathRef}
          fill="none"
          stroke="#020617"
          strokeWidth="8"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.85"
        />
        {/* Vibrant Emerald Electric Line */}
        <path
          ref={routePathRef}
          fill="none"
          stroke="#10b981"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="1.0"
        />
      </svg>
    </div>
  );
};
