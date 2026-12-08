'use client';

import { useRef, useState } from 'react';

const CX = 640;
const CY = 392;
const TICK = Math.PI / 180;

const ringTicks = Array.from({ length: 40 }, (_, i) => {
  const a = i * 9 * TICK;
  const x1 = CX + 244 * Math.cos(a);
  const y1 = CY + 244 * Math.sin(a);
  const x2 = CX + 257 * Math.cos(a);
  const y2 = CY + 257 * Math.sin(a);
  return (
    <line
      key={`ring-${i}`}
      x1={x1.toFixed(1)}
      y1={y1.toFixed(1)}
      x2={x2.toFixed(1)}
      y2={y2.toFixed(1)}
      stroke="#6E7E92"
      strokeOpacity="0.28"
    />
  );
});

const stations = [
  [24, 250],
  [96, 250],
  [168, 250],
  [252, 250],
  [314, 250],
].map(([deg, r]) => {
  const a = deg * TICK;
  return {
    x: (CX + r * Math.cos(a)).toFixed(1),
    y: (CY + r * Math.sin(a)).toFixed(1),
  };
});

function Track({ angle, offset, half, rails, railOpacity, tieOpacity, step = 48 }) {
  const ties = [];
  for (let x = CX - half; x <= CX + half; x += step) {
    ties.push(
      <line
        key={`tie-${angle}-${x}`}
        x1={x.toFixed(0)}
        y1={CY}
        x2={x.toFixed(0)}
        y2={CY + 13}
        stroke="#6E7E92"
        strokeOpacity={tieOpacity}
      />
    );
  }
  return (
    <g transform={`rotate(${angle} ${CX} ${CY}) translate(0 ${offset})`}>
      <line x1={CX - half} y1={CY} x2={CX + half} y2={CY} stroke={rails} strokeOpacity={railOpacity} />
      <line x1={CX - half} y1={CY + 13} x2={CX + half} y2={CY + 13} stroke={rails} strokeOpacity={railOpacity} />
      {ties}
    </g>
  );
}

/**
 * The hero railway schematic. Inline SVG so the train can run the loop, and the
 * whole diagram can be dragged to spin it.
 */
export default function RailLoop({ className = 'sr-orb' }) {
  const rotor = useRef(null);
  const drag = useRef({ active: false, lastX: 0, rotation: 0 });
  const [dragging, setDragging] = useState(false);

  const onPointerDown = (event) => {
    drag.current.active = true;
    drag.current.lastX = event.clientX;
    setDragging(true);
    if (event.currentTarget.setPointerCapture) {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
  };

  const onPointerMove = (event) => {
    if (!drag.current.active || !rotor.current) return;
    const delta = event.clientX - drag.current.lastX;
    drag.current.lastX = event.clientX;
    drag.current.rotation += delta * 0.45;
    rotor.current.style.transform = `rotate(${drag.current.rotation.toFixed(2)}deg)`;
  };

  const endDrag = (event) => {
    drag.current.active = false;
    setDragging(false);
    if (event.currentTarget.releasePointerCapture && event.pointerId != null) {
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch (err) {
        /* pointer already released */
      }
    }
  };

  return (
    <div
      className={`${className} sr-loop${dragging ? ' is-dragging' : ''}`}
      role="img"
      aria-label="Illustrative railway network loop with a train running the circle. Drag to spin the diagram."
      tabIndex={0}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onPointerLeave={endDrag}
      onKeyDown={(event) => {
        if (!rotor.current) return;
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
          event.preventDefault();
          drag.current.rotation += event.key === 'ArrowRight' ? 18 : -18;
          rotor.current.style.transform = `rotate(${drag.current.rotation.toFixed(2)}deg)`;
        }
      }}
    >
      <div className="sr-loop-rotor" ref={rotor}>
        <svg viewBox="0 0 960 820" className="sr-loop-svg" focusable="false" aria-hidden="true">
          <g className="sr-loop-under">
            <ellipse cx="640" cy="392" rx="438" ry="152" transform="rotate(56 640 392)" fill="none" stroke="#A08BFF" strokeOpacity="0.24" />
          </g>

          <circle cx={CX} cy={CY} r="257" fill="none" stroke="#8B6CFF" strokeOpacity="0.42" />
          <circle cx={CX} cy={CY} r="244" fill="none" stroke="#8B6CFF" strokeOpacity="0.28" />
          {ringTicks}
          <circle cx={CX} cy={CY} r="196" fill="none" stroke="#6E7E92" strokeOpacity="0.15" strokeDasharray="2 7" />

          <Track angle={-19} offset={-6} half={420} rails="#8B6CFF" railOpacity="0.44" tieOpacity="0.26" />
          <Track angle={64} offset={-50} half={340} rails="#A08BFF" railOpacity="0.32" tieOpacity="0.18" step={52} />
          <Track angle={9} offset={120} half={380} rails="#6E7E92" railOpacity="0.22" tieOpacity="0.13" step={56} />

          {stations.map((s, i) => (
            <g key={`station-${i}`}>
              <circle cx={s.x} cy={s.y} r="8" fill="none" stroke="#8B6CFF" strokeOpacity="0.65" />
              <circle cx={s.x} cy={s.y} r="3" fill="#8B6CFF" fillOpacity="0.9" />
            </g>
          ))}

          <g transform="rotate(-19 640 392)">
            <rect x="509" y="379" width="36" height="7" rx="1" fill="none" stroke="#6E7E92" strokeOpacity="0.5" />
            <rect x="877" y="252" width="36" height="7" rx="1" fill="none" stroke="#6E7E92" strokeOpacity="0.5" />
          </g>

          <g className="sr-loop-orbit">
            <g className="sr-loop-train" transform={`translate(${CX} ${CY - 250})`}>
              <rect x="-92" y="-7" width="30" height="14" rx="2" fill="#F5C518" fillOpacity="0.22" stroke="#E9A81B" strokeOpacity="0.7" />
              <rect x="-58" y="-7" width="30" height="14" rx="2" fill="#F5C518" fillOpacity="0.32" stroke="#E9A81B" strokeOpacity="0.8" />
              <rect x="-24" y="-8" width="46" height="16" rx="4" fill="#F5C518" fillOpacity="0.92" />
              <circle cx="-12" cy="9" r="2.4" fill="#9A6B06" fillOpacity="0.85" />
              <circle cx="8" cy="9" r="2.4" fill="#9A6B06" fillOpacity="0.85" />
            </g>
          </g>

          <g className="sr-loop-over">
            <ellipse cx="640" cy="392" rx="470" ry="176" transform="rotate(-19 640 392)" fill="none" stroke="#8B6CFF" strokeOpacity="0.2" />
            <ellipse cx="640" cy="392" rx="500" ry="96" transform="rotate(3 640 392)" fill="none" stroke="#A08BFF" strokeOpacity="0.3" />
          </g>
        </svg>
      </div>
    </div>
  );
}
