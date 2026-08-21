'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Map, Marker, AttributionControl, LngLatBounds, GeoJSONSource } from 'maplibre-gl';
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
  const markerRef = useRef<Marker | null>(null);
  const markerElementRef = useRef<HTMLDivElement | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    const initialLng = telemetry?.longitude || 0;
    const initialLat = telemetry?.latitude || 0;
    const hasCoords = initialLng !== 0 && initialLat !== 0;

    const map = new Map({
      container: mapContainerRef.current,
      style: (MAP_STYLES[mapStyleKey] || MAP_STYLES.dark).style,
      center: hasCoords ? [initialLng, initialLat] : [2.3522, 48.8566],
      zoom: hasCoords ? 16 : 13,
      pitch: pitch3D ? 55 : 0, // Defaults to 0 (2D)
      bearing: telemetry?.heading || 0,
      attributionControl: false,
    });

    map.addControl(new AttributionControl({ compact: true }), 'top-left');

    map.on('load', () => {
      setMapLoaded(true);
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

  // Handle Vehicle Marker & Position Updates
  useEffect(() => {
    if (!mapRef.current || !mapLoaded || !telemetry) return;
    if (telemetry.latitude === 0 && telemetry.longitude === 0) return;

    const lngLat: [number, number] = [telemetry.longitude, telemetry.latitude];

    // Create marker DOM element if not exists
    if (!markerRef.current) {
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

      markerRef.current = marker;
      markerElementRef.current = el;
    } else {
      markerRef.current.setLngLat(lngLat);
    }

    // Update Marker HTML styling with translated status
    if (markerElementRef.current) {
      const isDriving = telemetry.state === 'driving';
      const isCharging = telemetry.state === 'charging';
      const isAsleep = telemetry.state === 'asleep';

      let glowColor = 'rgba(0, 240, 170, 0.4)';
      let badgeBg = 'bg-emerald-400 text-slate-950';
      let statusText = `${telemetry.speed} km/h`;

      if (isCharging) {
        glowColor = 'rgba(0, 180, 216, 0.4)';
        badgeBg = 'bg-cyan-400 text-slate-950';
        statusText = `${telemetry.chargerPower} kW`;
      } else if (isAsleep) {
        glowColor = 'rgba(100, 116, 139, 0.3)';
        badgeBg = 'bg-slate-700 text-slate-200';
        statusText = t.asleep;
      } else if (!isDriving) {
        glowColor = 'rgba(255, 183, 3, 0.3)';
        badgeBg = 'bg-amber-400 text-slate-950';
        statusText = t.parked;
      }

      markerElementRef.current.innerHTML = `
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

    // Auto Follow Car
    if (followCar) {
      mapRef.current.easeTo({
        center: lngLat,
        bearing: telemetry.state === 'driving' ? telemetry.heading : mapRef.current.getBearing(),
        zoom: Math.max(mapRef.current.getZoom(), 16),
        duration: 1000,
      });
    }
  }, [telemetry, mapLoaded, followCar, t]);

  // Handle Drive Route Polyline Layer
  useEffect(() => {
    if (!mapRef.current || !mapLoaded) return;
    const map = mapRef.current;

    const sourceId = 'drive-route-source';
    const layerId = 'drive-route-line';
    const casingLayerId = 'drive-route-casing';

    if (!selectedDrivePoints || selectedDrivePoints.length === 0) {
      if (map.getLayer(layerId)) map.removeLayer(layerId);
      if (map.getLayer(casingLayerId)) map.removeLayer(casingLayerId);
      if (map.getSource(sourceId)) map.removeSource(sourceId);
      return;
    }

    const coordinates = selectedDrivePoints.map((p) => [p.longitude, p.latitude]);

    const geojsonData: Feature<LineString> = {
      type: 'Feature',
      properties: {},
      geometry: {
        type: 'LineString',
        coordinates,
      },
    };

    if (map.getSource(sourceId)) {
      (map.getSource(sourceId) as GeoJSONSource).setData(geojsonData);
    } else {
      map.addSource(sourceId, {
        type: 'geojson',
        data: geojsonData,
      });

      map.addLayer({
        id: casingLayerId,
        type: 'line',
        source: sourceId,
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
        },
        paint: {
          'line-color': '#000000',
          'line-width': 8,
          'line-opacity': 0.7,
        },
      });

      map.addLayer({
        id: layerId,
        type: 'line',
        source: sourceId,
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
        },
        paint: {
          'line-color': '#00f0aa',
          'line-width': 4,
          'line-opacity': 0.9,
        },
      });
    }

    // Fit bounds to the route
    if (coordinates.length > 1) {
      const bounds = coordinates.reduce(
        (acc, coord) => acc.extend(coord as [number, number]),
        new LngLatBounds(coordinates[0] as [number, number], coordinates[0] as [number, number])
      );
      map.fitBounds(bounds, { padding: 80, duration: 1000 });
    }
  }, [selectedDrivePoints, mapLoaded]);

  return <div ref={mapContainerRef} className="w-full h-full min-h-screen relative" />;
};
