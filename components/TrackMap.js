'use client';

import { useEffect, useRef, useState } from 'react';
import { useTheme } from './ThemeProvider';

export default function TrackMap({ trainData }) {
  const { theme } = useTheme();
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const leafletRef = useRef(null);
  const layersRef = useRef(null);
  const lastTrainRef = useRef('');
  const [mapReady, setMapReady] = useState(false);

  // Create the map once per theme. Telemetry refreshes must not tear it down.
  useEffect(() => {
    if (typeof window === 'undefined' || !mapContainerRef.current) return undefined;

    let cancelled = false;

    (async () => {
      const L = (await import('leaflet')).default;
      if (cancelled || !mapContainerRef.current) return;

      leafletRef.current = L;

      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }

      const map = L.map(mapContainerRef.current, {
        center: [23.5, 78.0],
        zoom: 6,
        zoomControl: true,
        scrollWheelZoom: true,
      });

      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors • Indian Railways Telemetry',
        maxZoom: 19,
      }).addTo(map);

      mapInstanceRef.current = map;
      lastTrainRef.current = '';
      setMapReady(true);
    })();

    return () => {
      cancelled = true;
      setMapReady(false);
      layersRef.current = null;
      if (mapInstanceRef.current) {
        try {
          mapInstanceRef.current.remove();
        } catch {
          // Ignore cleanup errors when the container is already detached.
        }
        mapInstanceRef.current = null;
      }
    };
  }, [theme]);

  // Redraw markers and the corridor line without resetting the user's pan/zoom.
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapInstanceRef.current;
    if (!mapReady || !L || !map || !trainData) return;

    if (layersRef.current) layersRef.current.remove();

    const group = L.layerGroup().addTo(map);
    layersRef.current = group;
    const isDark = theme === 'dark';

    const latLngs = [];

    if (trainData.route?.length) {
      trainData.route.forEach((stn) => {
        if (!stn.lat || !stn.lng) return;

        const point = [stn.lat, stn.lng];
        latLngs.push(point);

        const isCurrent = trainData.lastReportedStation === stn.code;
        const isNext = trainData.nextStation === stn.code;

        const stationIcon = L.divIcon({
          className: 'custom-station-icon',
          html: `
            <div style="display: flex; flex-direction: column; align-items: center; cursor: pointer;">
              <div style="
                width: ${isCurrent ? '18px' : isNext ? '14px' : '10px'};
                height: ${isCurrent ? '18px' : isNext ? '14px' : '10px'};
                border-radius: 50%;
                background: ${isCurrent ? '#ffd200' : isNext ? '#0284c7' : (stn.status === 'departed' ? '#10b981' : (isDark ? '#52525b' : '#94a3b8'))};
                border: 2px solid ${isDark ? '#000000' : '#ffffff'};
                box-shadow: 0 0 ${isCurrent ? '14px #ffd200' : isNext ? '10px #0284c7' : '4px rgba(0,0,0,0.4)'};
              "></div>
              <div style="
                margin-top: 3px;
                background: ${isDark ? '#09090b' : '#ffffff'};
                border: 1px solid ${isCurrent ? '#ffd200' : isNext ? '#0284c7' : (isDark ? '#27272a' : '#cbd5e1')};
                color: ${isCurrent ? (isDark ? '#ffd200' : '#854d0e') : isNext ? '#0284c7' : (isDark ? '#f4f4f5' : '#0f172a')};
                font-family: monospace;
                font-weight: 800;
                font-size: 10px;
                padding: 1px 5px;
                border-radius: 3px;
                white-space: nowrap;
                box-shadow: 0 2px 5px rgba(0,0,0,0.2);
              ">
                ${stn.code}
              </div>
            </div>
          `,
          iconSize: [44, 32],
          iconAnchor: [22, 9],
        });

        const marker = L.marker(point, { icon: stationIcon }).addTo(group);
        marker.bindPopup(`
          <div style="font-family: system-ui, sans-serif; font-size: 12px; color: ${isDark ? '#f4f4f5' : '#0f172a'}; min-width: 200px;">
            <div style="font-weight: 800; font-size: 13px; color: ${isDark ? '#ffd200' : '#854d0e'}; border-bottom: 1px solid ${isDark ? '#27272a' : '#e2e8f0'}; padding-bottom: 4px; margin-bottom: 4px;">
              ${stn.name} (${stn.code})
            </div>
            <div>Platform: <strong style="color: ${isDark ? '#ffd200' : '#b45309'};">${stn.platform || 'TBD'}</strong> ${stn.halt ? `• Halt: <strong style="color: #0284c7;">${stn.halt}</strong>` : ''}</div>
            <div>Sch Arr: <strong>${stn.scheduledArrival}</strong> | Sch Dep: <strong>${stn.scheduledDeparture}</strong></div>
            <div>Status: <span style="color: ${stn.status === 'departed' ? '#10b981' : '#f59e0b'}; font-weight: bold; text-transform: uppercase;">${stn.status}</span></div>
            ${stn.delay > 0 ? `<div style="color: #f59e0b; font-weight: bold; margin-top: 2px;">Delay: +${stn.delay} mins</div>` : '<div style="color: #10b981; font-weight: bold;">Right Time (RT)</div>'}
          </div>
        `);
      });
    }

    if (latLngs.length > 1) {
      L.polyline(latLngs, {
        color: isDark ? '#ffd200' : '#d97706',
        weight: 3.5,
        opacity: 0.9,
        dashArray: '8, 6',
        lineCap: 'round',
        lineJoin: 'round',
      }).addTo(group);
    }

    if (trainData.coordinates) {
      const trainPos = [trainData.coordinates.lat, trainData.coordinates.lng];
      const bearing = trainData.bearing || 180;

      const locomotiveIcon = L.divIcon({
        className: 'custom-loco-icon',
        html: `
          <div style="position: relative; display: flex; align-items: center; justify-content: center;">
            <div style="
              position: absolute;
              width: 44px;
              height: 44px;
              border-radius: 50%;
              background: ${isDark ? 'rgba(255, 210, 0, 0.25)' : 'rgba(234, 179, 8, 0.25)'};
              border: 1.5px solid #ffd200;
              animation: signalPulse 2s infinite ease-in-out;
            "></div>
            <div style="
              width: 32px;
              height: 32px;
              border-radius: 50%;
              background: #ffd200;
              color: #000000;
              display: flex;
              align-items: center;
              justify-content: center;
              font-size: 15px;
              box-shadow: 0 0 16px rgba(255, 210, 0, 0.9), inset 0 0 4px #fff;
              border: 2.5px solid ${isDark ? '#000000' : '#ffffff'};
              z-index: 10;
              transform: rotate(${bearing - 90}deg);
              transition: transform 0.5s ease;
            ">
              🚂
            </div>
          </div>
        `,
        iconSize: [44, 44],
        iconAnchor: [22, 22],
      });

      const trainMarker = L.marker(trainPos, { icon: locomotiveIcon, zIndexOffset: 1000 }).addTo(group);
      trainMarker.bindPopup(`
        <div style="font-family: system-ui, sans-serif; font-size: 12px; color: ${isDark ? '#f4f4f5' : '#0f172a'}; min-width: 200px;">
          <div style="font-weight: bold; color: ${isDark ? '#ffd200' : '#854d0e'}; font-size: 13px;">${trainData.trainName}</div>
          <div style="margin-top: 4px; font-weight: 600;">Speed: <span style="color: #10b981;">${trainData.speed || '112 km/h'}</span></div>
          <div>Bearing: <span style="color: #0284c7;">${bearing}° heading</span></div>
          <div style="margin-top: 2px;">Status: <span>${trainData.currentStatus}</span></div>
        </div>
      `);
    }

    // Fit only when the tracked train changes; refreshes keep the current view.
    if (latLngs.length > 1 && lastTrainRef.current !== trainData.trainNumber) {
      map.fitBounds(latLngs, { padding: [40, 40] });
      lastTrainRef.current = trainData.trainNumber;
    }
  }, [trainData, mapReady, theme]);

  return (
    <div className="relative w-full h-[400px] lg:h-[540px] rounded-lg overflow-hidden border-2 border-slate-200 dark:border-zinc-800 shadow-md transition-colors">
      <div ref={mapContainerRef} className="w-full h-full" />

      <div className="absolute top-3 right-3 z-[400] max-w-[calc(100%-1.5rem)] bg-white/95 dark:bg-black/90 backdrop-blur-sm border border-slate-200 dark:border-zinc-800 rounded-md px-3 py-1.5 text-xs text-slate-900 dark:text-white font-mono flex items-center gap-2 shadow-lg">
        <span className="signal-lamp green signal-pulse shrink-0" />
        <span className="font-semibold">CORRIDOR MAP • GPS TRACK VIEW</span>
      </div>

      <div className="absolute bottom-3 right-3 z-[400] bg-white/95 dark:bg-black/90 backdrop-blur-sm border border-slate-200 dark:border-zinc-800 rounded px-2.5 py-1 text-[11px] text-slate-600 dark:text-zinc-400 font-mono shadow-lg">
        LEAFLET.JS RAIL NETWORK
      </div>
    </div>
  );
}
