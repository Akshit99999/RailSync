'use client';

import { useEffect } from 'react';

const TILT_SELECTOR = [
  '.sr-cap',
  '.sr-sched',
  '.sr-close-panel',
  '.sr-band-in',
  '.sr-stat',
  '.sr-board',
  '.station-signboard',
  '.capability-card',
  '.ps-card',
  '.rail-3d',
].join(', ');

/**
 * Spatial3DEngine attaches lightweight event-delegated 3D perspective tilt
 * and dynamic specular sheen coordinates (--rx, --ry, --mx, --my) across every
 * interactive surface in the application.
 */
export default function Spatial3DEngine() {
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia('(pointer: fine)').matches;

    // Restore persisted 3D depth preference (defaults to immersive 3D on)
    try {
      const pref = localStorage.getItem('railsync_3d');
      document.documentElement.setAttribute('data-rail-3d', pref === 'flat' ? 'flat' : 'on');
    } catch {
      document.documentElement.setAttribute('data-rail-3d', 'on');
    }

    if (reduceMotion || !finePointer) return undefined;

    let activeCard = null;
    let rafId = 0;
    let latestEvent = null;

    const resetCard = (el) => {
      if (!el) return;
      el.style.removeProperty('--rx');
      el.style.removeProperty('--ry');
      el.style.removeProperty('--mx');
      el.style.removeProperty('--my');
      el.classList.remove('is-tilting');
    };

    const updateTilt = () => {
      rafId = 0;
      if (!latestEvent) return;
      if (document.documentElement.getAttribute('data-rail-3d') === 'flat') {
        if (activeCard) {
          resetCard(activeCard);
          activeCard = null;
        }
        return;
      }

      const target = latestEvent.target;
      const card = target instanceof Element ? target.closest(TILT_SELECTOR) : null;

      if (activeCard && activeCard !== card) {
        resetCard(activeCard);
      }

      if (!card) {
        activeCard = null;
        return;
      }

      activeCard = card;
      const rect = card.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const px = Math.max(0, Math.min(1, (latestEvent.clientX - rect.left) / rect.width));
      const py = Math.max(0, Math.min(1, (latestEvent.clientY - rect.top) / rect.height));

      // Keep wide panels subtly tilted (~2.5-4 deg) and compact cards punchier (~7 deg)
      const scale = rect.width > 580 ? 3.2 : 7.0;
      const ry = ((px - 0.5) * scale).toFixed(2);
      const rx = ((0.5 - py) * scale).toFixed(2);

      card.classList.add('is-tilting');
      card.style.setProperty('--rx', `${rx}deg`);
      card.style.setProperty('--ry', `${ry}deg`);
      card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
      card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
    };

    const onPointerMove = (e) => {
      latestEvent = e;
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateTilt);
      }
    };

    const onPointerLeaveWindow = () => {
      if (activeCard) {
        resetCard(activeCard);
        activeCard = null;
      }
    };

    document.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('blur', onPointerLeaveWindow);
    document.addEventListener('mouseleave', onPointerLeaveWindow);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      document.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('blur', onPointerLeaveWindow);
      document.removeEventListener('mouseleave', onPointerLeaveWindow);
    };
  }, []);

  return null;
}
