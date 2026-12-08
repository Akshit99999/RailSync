'use client';

import { useEffect, useRef, useState } from 'react';

const DEG = Math.PI / 180;

function rotate3D(x, y, z, pitch, yaw) {
  // Rotate around Y (yaw)
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const x1 = x * cosY + z * sinY;
  const z1 = -x * sinY + z * cosY;
  const y1 = y;

  // Rotate around X (pitch)
  const cosX = Math.cos(pitch);
  const sinX = Math.sin(pitch);
  const y2 = y1 * cosX - z1 * sinX;
  const z2 = y1 * sinX + z1 * cosX;

  return { x: x1, y: y2, z: z2 };
}

function pointOnTiltedOrbit(theta, r, incX, incZ) {
  // Base circle in XZ plane
  const x0 = r * Math.cos(theta);
  const y0 = 0;
  const z0 = r * Math.sin(theta);

  // Tilt around X
  const cosX = Math.cos(incX);
  const sinX = Math.sin(incX);
  const y1 = y0 * cosX - z0 * sinX;
  const z1 = y0 * sinX + z0 * cosX;
  const x1 = x0;

  // Tilt around Z
  const cosZ = Math.cos(incZ);
  const sinZ = Math.sin(incZ);
  return {
    x: x1 * cosZ - y1 * sinZ,
    y: x1 * sinZ + y1 * cosZ,
    z: z1,
  };
}

// 5 distinct 3D orbital tracks with articulated trains wrapping the globe
const ORBITS = [
  {
    radius: 1.08,
    incX: 0.42,
    incZ: -0.32,
    speed: 0.0085,
    phase: 0.2,
    cars: 5,
    carSpan: 0.075,
    locoColor: '#f59e0b',
    coachColor: '#fbbf24',
    ringOpacity: 0.36,
  },
  {
    radius: 1.12,
    incX: -0.58,
    incZ: 0.44,
    speed: -0.0068,
    phase: 2.1,
    cars: 4,
    carSpan: 0.072,
    locoColor: '#8b5cf6',
    coachColor: '#a78bfa',
    ringOpacity: 0.28,
  },
  {
    radius: 1.04,
    incX: 1.05,
    incZ: 0.25,
    speed: 0.0074,
    phase: 4.0,
    cars: 5,
    carSpan: 0.068,
    locoColor: '#10b981',
    coachColor: '#34d399',
    ringOpacity: 0.24,
  },
  {
    radius: 1.16,
    incX: -0.18,
    incZ: -0.82,
    speed: 0.0056,
    phase: 1.1,
    cars: 4,
    carSpan: 0.07,
    locoColor: '#f59e0b',
    coachColor: '#fcd34d',
    ringOpacity: 0.22,
  },
  {
    radius: 1.01,
    incX: 0.82,
    incZ: -0.62,
    speed: -0.0092,
    phase: 5.2,
    cars: 3,
    carSpan: 0.074,
    locoColor: '#3b82f6',
    coachColor: '#60a5fa',
    ringOpacity: 0.22,
  },
];

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

/**
 * Interactive 3D orbital globe with multiple articulated trains wrapping
 * tilted 3D rail rings. Drag in any direction to rotate; scroll to zoom.
 */
export default function RailLoop({ className = 'sr-orb' }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const stateRef = useRef({
    pitch: 0.32,
    yaw: 0.45,
    velPitch: 0,
    velYaw: 0.0022,
    zoom: 1.0,
    targetZoom: 1.0,
    dragging: false,
    lastX: 0,
    lastY: 0,
    time: 0,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    let width = 640;
    let height = 580;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let rafId = 0;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(280, rect.width);
      height = Math.max(280, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(container);

    const draw = () => {
      const s = stateRef.current;
      const isDark = document.documentElement.classList.contains('dark');

      if (!s.dragging) {
        s.pitch = clamp(s.pitch + s.velPitch, -1.45, 1.45);
        s.yaw += s.velYaw;
        s.velPitch *= 0.93;
        // Maintain a gentle ambient spin once flick velocity settles
        s.velYaw = s.velYaw * 0.94 + 0.0022 * 0.06;
      }

      s.zoom += (s.targetZoom - s.zoom) * 0.14;
      s.time += 1;

      const cx = width * 0.5;
      const cy = height * 0.5;
      const sphereR = Math.min(width, height) * 0.34 * s.zoom;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      const sphereFill = isDark ? 'rgba(18, 24, 33, 0.85)' : 'rgba(255, 255, 255, 0.72)';
      const sphereRim = isDark ? 'rgba(167, 139, 250, 0.34)' : 'rgba(99, 102, 241, 0.28)';
      const gratColor = isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(100, 116, 139, 0.14)';
      const ringColor = isDark ? '167, 139, 250' : '99, 102, 241';

      // Helper to project any 3D unit-scaled point
      const project = (px, py, pz) => {
        const r = rotate3D(px, py, pz, s.pitch, s.yaw);
        return {
          x: cx + r.x * sphereR,
          y: cy - r.y * sphereR,
          z: r.z,
        };
      };

      // Helper to draw back-hemisphere segments of all orbits behind the sphere
      const drawOrbitSegmentPass = (frontPass) => {
        ORBITS.forEach((orbit) => {
          const steps = 110;
          // 1. Draw orbit track rail + subtle sleepers
          ctx.lineWidth = 1.1;
          for (let i = 0; i < steps; i++) {
            const t0 = (i / steps) * Math.PI * 2;
            const t1 = ((i + 1) / steps) * Math.PI * 2;
            const p0 = pointOnTiltedOrbit(t0, orbit.radius, orbit.incX, orbit.incZ);
            const p1 = pointOnTiltedOrbit(t1, orbit.radius, orbit.incX, orbit.incZ);
            const proj0 = project(p0.x, p0.y, p0.z);
            const proj1 = project(p1.x, p1.y, p1.z);
            const midZ = (proj0.z + proj1.z) * 0.5;
            const isFront = midZ >= 0;
            if (isFront !== frontPass) continue;

            ctx.strokeStyle = `rgba(${ringColor}, ${isFront ? orbit.ringOpacity : orbit.ringOpacity * 0.28})`;
            ctx.beginPath();
            ctx.moveTo(proj0.x, proj0.y);
            ctx.lineTo(proj1.x, proj1.y);
            ctx.stroke();
          }

          // 2. Draw articulated multi-car train along this 3D orbit
          const headAngle = orbit.phase + s.time * orbit.speed;
          const dir = orbit.speed >= 0 ? 1 : -1;

          for (let c = orbit.cars - 1; c >= 0; c--) {
            const carCenter = headAngle - dir * c * (orbit.carSpan + 0.018);
            const startT = carCenter - dir * (orbit.carSpan * 0.5);
            const endT = carCenter + dir * (orbit.carSpan * 0.5);

            const samples = 6;
            const pts = [];
            let avgZ = 0;
            for (let j = 0; j <= samples; j++) {
              const t = startT + (endT - startT) * (j / samples);
              const raw = pointOnTiltedOrbit(t, orbit.radius, orbit.incX, orbit.incZ);
              const pr = project(raw.x, raw.y, raw.z);
              pts.push(pr);
              avgZ += pr.z;
            }
            avgZ /= pts.length;
            const isFront = avgZ >= 0;
            if (isFront !== frontPass) continue;

            const isLoco = c === 0;
            const carAlpha = isFront ? (isLoco ? 0.96 : 0.72 - c * 0.09) : 0.16;

            ctx.save();
            ctx.globalAlpha = Math.max(0.12, carAlpha);
            ctx.strokeStyle = isLoco ? orbit.locoColor : orbit.coachColor;
            ctx.lineWidth = (isLoco ? 6.2 : 4.6) * clamp(s.zoom, 0.85, 1.45);
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.beginPath();
            pts.forEach((pt, idx) => {
              if (idx === 0) ctx.moveTo(pt.x, pt.y);
              else ctx.lineTo(pt.x, pt.y);
            });
            ctx.stroke();

            // Lead locomotive headlight
            if (isLoco && isFront) {
              const nose = pts[pts.length - 1];
              ctx.fillStyle = '#fffdf2';
              ctx.beginPath();
              ctx.arc(nose.x, nose.y, 2.2 * clamp(s.zoom, 0.85, 1.4), 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }
        });
      };

      // Pass 1: Back-hemisphere orbits & trains (behind the 3D globe)
      drawOrbitSegmentPass(false);

      // Pass 2: 3D Sphere body + wireframe latitude/longitude graticules
      const halo = ctx.createRadialGradient(cx, cy, sphereR * 0.75, cx, cy, sphereR * 1.18);
      halo.addColorStop(0, isDark ? 'rgba(139, 108, 255, 0.10)' : 'rgba(99, 102, 241, 0.06)');
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, sphereR * 1.18, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, sphereR, 0, Math.PI * 2);
      ctx.fillStyle = sphereFill;
      ctx.fill();
      ctx.clip();

      ctx.strokeStyle = gratColor;
      ctx.lineWidth = 1;

      // Latitude rings
      for (let lat = -60; lat <= 60; lat += 30) {
        const phi = lat * DEG;
        const rLat = Math.cos(phi);
        const yLat = Math.sin(phi);
        ctx.beginPath();
        let started = false;
        for (let lng = 0; lng <= 360; lng += 6) {
          const lam = lng * DEG;
          const pt = project(rLat * Math.sin(lam), yLat, rLat * Math.cos(lam));
          if (pt.z >= 0) {
            if (!started) {
              ctx.moveTo(pt.x, pt.y);
              started = true;
            } else {
              ctx.lineTo(pt.x, pt.y);
            }
          } else {
            started = false;
          }
        }
        ctx.stroke();
      }

      // Longitude meridians
      for (let lng = 0; lng < 180; lng += 30) {
        const lam = lng * DEG;
        ctx.beginPath();
        let started = false;
        for (let lat = -90; lat <= 90; lat += 5) {
          const phi = lat * DEG;
          const pt = project(Math.cos(phi) * Math.sin(lam), Math.sin(phi), Math.cos(phi) * Math.cos(lam));
          if (pt.z >= 0) {
            if (!started) {
              ctx.moveTo(pt.x, pt.y);
              started = true;
            } else {
              ctx.lineTo(pt.x, pt.y);
            }
          } else {
            started = false;
          }
        }
        ctx.stroke();
      }

      ctx.restore();

      // Sphere outer rim
      ctx.strokeStyle = sphereRim;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(cx, cy, sphereR, 0, Math.PI * 2);
      ctx.stroke();

      // Pass 3: Front-hemisphere orbits & trains (wrapping in front of the 3D globe)
      drawOrbitSegmentPass(true);

      ctx.restore();
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  // Scroll wheel zooms the 3D globe smoothly without jumping the page
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const onWheel = (event) => {
      event.preventDefault();
      const s = stateRef.current;
      const factor = event.deltaY < 0 ? 1.1 : 0.91;
      s.targetZoom = clamp(s.targetZoom * factor, 0.7, 2.2);
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const onPointerDown = (event) => {
    const s = stateRef.current;
    s.dragging = true;
    s.lastX = event.clientX;
    s.lastY = event.clientY;
    s.velPitch = 0;
    s.velYaw = 0;
    setDragging(true);
    if (event.currentTarget.setPointerCapture) {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
  };

  const onPointerMove = (event) => {
    const s = stateRef.current;
    if (!s.dragging) return;
    const dx = event.clientX - s.lastX;
    const dy = event.clientY - s.lastY;
    s.lastX = event.clientX;
    s.lastY = event.clientY;

    const dYaw = dx * 0.0085;
    const dPitch = dy * 0.0085;
    s.yaw += dYaw;
    s.pitch = clamp(s.pitch + dPitch, -1.45, 1.45);
    s.velYaw = dYaw * 0.85;
    s.velPitch = dPitch * 0.85;
  };

  const endDrag = (event) => {
    stateRef.current.dragging = false;
    setDragging(false);
    if (event.currentTarget.releasePointerCapture && event.pointerId != null) {
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch {
        /* pointer already released */
      }
    }
  };

  return (
    <div
      ref={containerRef}
      className={`${className} sr-loop${dragging ? ' is-dragging' : ''}`}
      role="img"
      aria-label="Interactive 3D globe with multiple trains orbiting on tilted railway rings. Drag in any direction to rotate and scroll to zoom."
      tabIndex={0}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onPointerLeave={() => {
        stateRef.current.dragging = false;
        setDragging(false);
      }}
      onKeyDown={(event) => {
        const s = stateRef.current;
        if (event.key === 'ArrowRight') {
          event.preventDefault();
          s.velYaw += 0.035;
        } else if (event.key === 'ArrowLeft') {
          event.preventDefault();
          s.velYaw -= 0.035;
        } else if (event.key === 'ArrowUp') {
          event.preventDefault();
          s.velPitch -= 0.03;
        } else if (event.key === 'ArrowDown') {
          event.preventDefault();
          s.velPitch += 0.03;
        }
      }}
    >
      <canvas ref={canvasRef} className="sr-globe-canvas" />
    </div>
  );
}
