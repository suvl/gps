'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Map, Marker, AttributionControl, GeoJSONSource } from 'maplibre-gl';
import type { Feature, LineString } from 'geojson';
import 'maplibre-gl/dist/maplibre-gl.css';
import { CarTelemetry, DriveRoutePoint } from '@/lib/types';
import { Translations } from '@/lib/i18n';
import { MAP_STYLES } from '@/styles/map-styles';

interface MapViewProps {
  telemetry: CarTelemetry | null;
  selectedDrivePoints: DriveRoutePoint[] | null;
  mapStyleKey: string;
  followCar: boolean;
  pitch3D: boolean;
  onCarClick?: () => void;
  t: Translations;
}

const ROUTE_SOURCE_ID = 'drive-route-source';
const ROUTE_LINE_ID = 'drive-route-line';
const ROUTE_CASING_ID = 'drive-route-casing';

export const MapView: React.FC<MapViewProps> = ({
  telemetry,
  selectedDrivePoints,
  mapStyleKey,
  followCar,
  pitch3D,
  onCarClick,
  t,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<Map | null>(null);
  
  const carMarkerRef = useRef<Marker | null>(null);
  const carMarkerElRef = useRef<HTMLDivElement | null>(null);

  const startMarkerRef = useRef<Marker | null>(null);
  const endMarkerRef = useRef<Marker | null>(null);

  const [mapLoaded, setMapLoaded] = useState(false);

  // Keep latest points in a ref for style change events
  const pointsRef = useRef<DriveRoutePoint[] | null>(selectedDrivePoints);
  pointsRef.current = selectedDrivePoints;

  // Helper to ensure route source & layers are attached to current style
  const ensureRouteLayersExist = (map: Map) => {
    if (!map.isStyleLoaded()) return false;

    // Check if source exists
    if (!map.getSource(ROUTE_SOURCE_ID)) {
      map.addSource(ROUTE_SOURCE_ID, {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: {
            type: 'LineString',
            coordinates: [],
          },
        },
      });
    }

    // Check if casing layer exists
    if (!map.getLayer(ROUTE_CASING_ID)) {
      map.addLayer({
        id: ROUTE_CASING_ID,
        type: 'line',
        source: ROUTE_SOURCE_ID,
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
        },
        paint: {
          'line-color': '#020617',
          'line-width': 9,
          'line-opacity': 0.85,
        },
      });
    }

    // Check if main electric line exists
    if (!map.getLayer(ROUTE_LINE_ID)) {
      map.addLayer({
        id: ROUTE_LINE_ID,
        type: 'line',
        source: ROUTE_SOURCE_ID,
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
        },
        paint: {
          'line-color': '#00f0aa',
          'line-width': 5,
          'line-opacity': 1.0,
        },
      });
    }

    return true;
  };

  // Helper to update the route path data and waypoint markers
  const updateRouteData = useCallback(() => {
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

    const points = pointsRef.current;

    // If no points, clear geojson data
    if (!points || points.length === 0) {
      if (map.isStyleLoaded() && map.getSource(ROUTE_SOURCE_ID)) {
        (map.getSource(ROUTE_SOURCE_ID) as GeoJSONSource).setData({
          type: 'Feature',
          properties: {},
          geometry: {
            type: 'LineString',
            coordinates: [],
          },
        });
      }
      return;
    }

    // Filter valid coordinate pairs [lng, lat]
    const coordinates: [number, number][] = [];
    for (const p of points) {
      const lng = Number(p.longitude);
      const lat = Number(p.latitude);
      if (!isNaN(lng) && !isNaN(lat) && (lng !== 0 || lat !== 0)) {
        coordinates.push([lng, lat]);
      }
    }

    if (coordinates.length === 0) return;

    const geojsonData: Feature<LineString> = {
      type: 'Feature',
      properties: {},
      geometry: {
        type: 'LineString',
        coordinates,
      },
    };

    // 2. Ensure layers exist and set data
    if (map.isStyleLoaded()) {
      ensureRouteLayersExist(map);
      const source = map.getSource(ROUTE_SOURCE_ID) as GeoJSONSource | undefined;
      if (source) {
        source.setData(geojsonData);
      }
    }

    // 3. Place Waypoint A (Start) & B (End)
    const startCoord = coordinates[0];
    const endCoord = coordinates[coordinates.length - 1];

    const startEl = document.createElement('div');
    startEl.className = 'w-7 h-7 rounded-full bg-emerald-500 text-slate-950 font-black text-xs flex items-center justify-center border-2 border-white shadow-2xl select-none pointer-events-none';
    startEl.innerText = 'A';
    startMarkerRef.current = new Marker({ element: startEl }).setLngLat(startCoord).addTo(map);

    if (coordinates.length > 1) {
      const endEl = document.createElement('div');
      endEl.className = 'w-7 h-7 rounded-full bg-cyan-400 text-slate-950 font-black text-xs flex items-center justify-center border-2 border-white shadow-2xl select-none pointer-events-none';
      endEl.innerText = 'B';
      endMarkerRef.current = new Marker({ element: endEl }).setLngLat(endCoord).addTo(map);
    }

    // 4. Fit Bounds safely
    let minLng = Infinity, maxLng = -Infinity, minLat = Infinity, maxLat = -Infinity;
    for (const [lng, lat] of coordinates) {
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
  }, []);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    const initialLng = telemetry?.longitude || -0.334194;
    const initialLat = telemetry?.latitude || 39.465017;
    const hasCoords = initialLng !== 0 && initialLat !== 0;

    const map = new Map({
      container: mapContainerRef.current,
      style: (MAP_STYLES[mapStyleKey] || MAP_STYLES.dark).style,
      center: hasCoords ? [initialLng, initialLat] : [-0.334194, 39.465017],
      zoom: hasCoords ? 16 : 14,
      pitch: pitch3D ? 55 : 0, // Defaults to 0 (2D)
      bearing: telemetry?.heading || 0,
      attributionControl: false,
    });

    map.addControl(new AttributionControl({ compact: true }), 'top-left');

    map.on('load', () => {
      ensureRouteLayersExist(map);
      setMapLoaded(true);
      updateRouteData();
    });

    // Re-bind layers whenever the map style finishes loading
    map.on('style.load', () => {
      ensureRouteLayersExist(map);
      updateRouteData();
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

  // Handle 3D Pitch toggle
  useEffect(() => {
    if (!mapRef.current) return;
    mapRef.current.easeTo({
      pitch: pitch3D ? 55 : 0,
      duration: 800,
    });
  }, [pitch3D]);

  // Update Route Polyline when selectedDrivePoints changes
  useEffect(() => {
    if (mapLoaded) {
      updateRouteData();
    }
  }, [selectedDrivePoints, mapLoaded, updateRouteData]);

  // Handle Vehicle Marker & Live Telemetry Updates
  useEffect(() => {
    if (!mapRef.current || !mapLoaded || !telemetry) return;
    if (telemetry.latitude === 0 && telemetry.longitude === 0) return;

    const lngLat: [number, number] = [telemetry.longitude, telemetry.latitude];

    // Create car marker DOM element if not exists
    if (!carMarkerRef.current) {
      const el = document.createElement('div');
      el.className = 'car-marker-container group cursor-pointer';
      el.onclick = () => onCarClick?.();

      const marker = new Marker({
        element: el,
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

    // Update Car Marker HTML
    if (carMarkerElRef.current) {
      const isDriving = telemetry.state === 'driving';
      const isCharging = telemetry.state === 'charging';
      const isAsleep = telemetry.state === 'asleep';

      let glowColor = 'rgba(16, 185, 129, 0.4)';
      let badgeBg = 'bg-emerald-500 text-slate-950';
      let statusText = `${telemetry.speed} km/h`;

      if (isCharging) {
        glowColor = 'rgba(6, 182, 212, 0.4)';
        badgeBg = 'bg-cyan-400 text-slate-950';
        statusText = `${telemetry.chargerPower} kW`;
      } else if (isAsleep) {
        glowColor = 'rgba(100, 116, 139, 0.3)';
        badgeBg = 'bg-slate-700 text-slate-200';
        statusText = t.asleep;
      } else if (!isDriving) {
        glowColor = 'rgba(245, 158, 11, 0.3)';
        badgeBg = 'bg-amber-400 text-slate-950';
        statusText = t.parked;
      }

      carMarkerElRef.current.innerHTML = `
        <div class="relative flex flex-col items-center justify-center transform -translate-x-1/2 -translate-y-1/2">
          <!-- Live pulse ring -->
          <div class="absolute w-14 h-14 rounded-full animate-ping opacity-30" style="background-color: ${glowColor};"></div>
          
          <!-- Heading direction indicator -->
          <div class="w-12 h-12 rounded-full flex items-center justify-center relative shadow-2xl transition-transform duration-300" style="transform: rotate(${telemetry.heading}deg);">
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

          <!-- Speed / Status Floating Badge -->
          <div class="mt-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${badgeBg} shadow-md whitespace-nowrap">
            ${statusText}
          </div>
        </div>
      `;
    }

    // Auto Follow Car (only if no historical route is currently selected)
    if (followCar && (!selectedDrivePoints || selectedDrivePoints.length === 0)) {
      mapRef.current.easeTo({
        center: lngLat,
        bearing: telemetry.state === 'driving' ? telemetry.heading : mapRef.current.getBearing(),
        zoom: Math.max(mapRef.current.getZoom(), 16),
        duration: 1000,
      });
    }
  }, [telemetry, mapLoaded, followCar, selectedDrivePoints, t]);

  return <div ref={mapContainerRef} className="w-full h-full min-h-screen relative" />;
};
