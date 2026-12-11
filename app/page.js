'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Box, Moon, Sun } from 'lucide-react';
import RailwayScene3D from '@/components/RailwayScene3D';
import { useTheme } from '@/components/ThemeProvider';
import { useAuth } from '@/components/AuthProvider';

const ARROW = (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M7 7h10v10" />
    <path d="M7 17 17 7" />
  </svg>
);

const ENTRIES = [
  { label: 'Running status', href: '/overview?tab=live&train=12952' },
  { label: 'Station board', href: '/overview?tab=station-board' },
  { label: 'RailCare', href: '/railcare' },
  { label: 'PNR status', href: '/overview?tab=pnr' },
  { label: 'Fares', href: '/overview?tab=fare-calculator' },
];

export default function BrandHome() {
  const { theme, toggleTheme, mounted } = useTheme();
  const { user } = useAuth();
  const [depth3D, setDepth3D] = useState(true);
  const l1Ref = useRef(null);
  const l2Ref = useRef(null);
  const logoRef = useRef(null);

  useEffect(() => {
    try {
      setDepth3D(localStorage.getItem('railsync_3d') !== 'flat');
    } catch {}
  }, []);

  const handle3DToggle = () => {
    const next = !depth3D;
    setDepth3D(next);
    document.documentElement.setAttribute('data-rail-3d', next ? 'on' : 'flat');
    try {
      localStorage.setItem('railsync_3d', next ? 'on' : 'flat');
    } catch {}
  };

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return undefined;

    let cleanup = () => {};
    let cancelled = false;

    (async () => {
      const { gsap } = await import('gsap');
      if (cancelled) return;

      /* Only the decorative offset layers move. Text and card never start hidden. */
      gsap.fromTo(
        l1Ref.current,
        { x: -18, y: 18, opacity: 0.35 },
        { x: -7, y: 7, opacity: 0.85, duration: 0.8, ease: 'power3.out' }
      );
      gsap.fromTo(
        l2Ref.current,
        { x: 16, y: -16, opacity: 0.2 },
        { x: 6, y: -6, opacity: 0.62, duration: 0.8, ease: 'power3.out', delay: 0.06 }
      );

      const spread = { value: 1 };
      const pointer = { dx: 0, dy: 0 };

      const paint = () => {
        gsap.set(l1Ref.current, {
          x: -7 * spread.value + pointer.dx * 6,
          y: 7 * spread.value + pointer.dy * 5,
        });
        gsap.set(l2Ref.current, {
          x: 6 * spread.value - pointer.dx * 5,
          y: -6 * spread.value - pointer.dy * 4,
        });
      };

      const onMove = (event) => {
        const cx = window.innerWidth / 2;
        const cy = window.innerHeight / 2;
        pointer.dx = (event.clientX - cx) / cx;
        pointer.dy = (event.clientY - cy) / cy;
        paint();
      };

      const onEnter = () => {
        gsap.to(spread, { value: 2.6, duration: 0.4, ease: 'power2.out', onUpdate: paint });
      };
      const onLeave = () => {
        gsap.to(spread, { value: 1, duration: 0.5, ease: 'power2.out', onUpdate: paint });
      };

      const logo = logoRef.current;
      window.addEventListener('pointermove', onMove);
      if (logo) {
        logo.addEventListener('pointerenter', onEnter);
        logo.addEventListener('pointerleave', onLeave);
      }

      cleanup = () => {
        window.removeEventListener('pointermove', onMove);
        if (logo) {
          logo.removeEventListener('pointerenter', onEnter);
          logo.removeEventListener('pointerleave', onLeave);
        }
      };
    })();

    return () => {
      cancelled = true;
      cleanup();
    };
  }, []);

  return (
    <div className="ps">
      <RailwayScene3D variant="hero" />
      <span className="ps-edge l" aria-hidden="true" />
      <span className="ps-edge r" aria-hidden="true" />
      <div className="ps-wrap">
        <header className="ps-nav">
          <Link className="ps-brand" href="/" aria-label="RailSync home">
            <span className="ps-brand-mark" aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8 3.1V7a4 4 0 0 0 8 0V3.1" />
                <path d="M9 19c-2.8 0-5-2.2-5-5v-4a8 8 0 0 1 16 0v4c0 2.8-2.2 5-5 5Z" />
                <path d="m8 19-2 3" />
                <path d="m16 19 2 3" />
              </svg>
            </span>
            <span className="ps-brand-word">RailSync</span>
            <span className="ps-brand-meta">
              <span>Indian Railways</span>
              <span>Passenger information</span>
            </span>
          </Link>

          <nav className="ps-nav-links" aria-label="Primary">
            <a href="/overview">Overview</a>
            <a href="/overview?tab=live">Running status</a>
            <a href="/overview?tab=station-board">Station board</a>
            <a href="/overview?tab=pnr">PNR status</a>
          </nav>
          <a className="ps-nav-auth" href={user ? '/account' : '/login'}>
            {user ? 'Account' : 'Sign in'}
          </a>

          <span className="ps-status">
            <span className="sr-signal a" aria-hidden="true" />
            Sample data
          </span>
          <div className="ps-controls" role="group" aria-label="Display controls">
            <button
              type="button"
              className={`ps-ctrl${depth3D ? ' is-on' : ''}`}
              onClick={handle3DToggle}
              aria-label={depth3D ? 'Switch to flat timetable mode' : 'Enable 3D spatial depth'}
              title={depth3D ? '3D spatial depth: ON' : '3D spatial depth: OFF'}
              aria-pressed={depth3D}
            >
              <Box size={14} aria-hidden="true" />
              <span>3D</span>
            </button>
            <button
              type="button"
              className="ps-ctrl"
              onClick={toggleTheme}
              aria-label={mounted && theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={mounted && theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              aria-pressed={mounted ? theme === 'dark' : false}
            >
              {mounted && theme === 'dark' ? <Moon size={14} aria-hidden="true" /> : <Sun size={14} aria-hidden="true" />}
              <span>{mounted && theme === 'dark' ? 'Dark' : 'Light'}</span>
            </button>
          </div>
          <a className="ps-btn" href="/overview">
            Enter RailSync {ARROW}
          </a>
        </header>

        <main className="ps-frame">
          <div className="ps-frame-meta">
            <span>Indian Railways · 17 zones</span>
            <span>Running status · Station boards · PNR · Fares</span>
            <span>12952 · 16:55</span>
          </div>

          <div className="ps-hero">
            <div>
              <h1 className="ps-logo" ref={logoRef}>
                <span className="ps-logo-layer l1" ref={l1Ref} aria-hidden="true">
                  RailSync
                </span>
                <span className="ps-logo-layer l2" ref={l2Ref} aria-hidden="true">
                  RailSync
                </span>
                <span className="ps-logo-face">RailSync</span>
              </h1>
              <div className="ps-actions" style={{ marginTop: 64 }}>
                <a className="ps-btn" href="/overview">
                  Enter RailSync {ARROW}
                </a>
                <a className="sr-textbtn" href="/overview?tab=live&train=12952">
                  Check train 12952 {ARROW}
                </a>
              </div>
            </div>

            <aside className="ps-card" aria-labelledby="ps-card-title">
              <div className="ps-card-label">
                <span className="sr-label">Featured service</span>
                <span className="ps-card-num">12952</span>
              </div>
              <h2 id="ps-card-title">Tejas Rajdhani Express</h2>
              <div className="ps-card-route">NDLS 16:55 → MMCT 08:35 (+1)</div>
              <div className="ps-card-stats">
                <div className="ps-stat">
                  <span className="v">1,384 km</span>
                  <span className="k">Distance</span>
                </div>
                <div className="ps-stat">
                  <span className="v">15h 40m</span>
                  <span className="k">Journey</span>
                </div>
                <div className="ps-stat">
                  <span className="v">6</span>
                  <span className="k">Halts</span>
                </div>
                <div className="ps-stat">
                  <span className="v">Daily</span>
                  <span className="k">Runs</span>
                </div>
              </div>
              <div className="ps-card-actions" style={{ gap: 24 }}>
                <a href="/overview?tab=live&train=12952">Open running status {ARROW}</a>
                <a href="/overview?tab=station-board">Open station board {ARROW}</a>
              </div>
            </aside>
          </div>

          <div className="ps-meta-strip">
            <div>
              <span className="k">Corridor</span>
              <span className="v">New Delhi → Mumbai Central</span>
            </div>
            <div>
              <span className="k">Rake</span>
              <span className="v">WAP-7 + LHB · 22 coaches</span>
            </div>
            <div>
              <span className="k">Data</span>
              <span className="v">Built-in simulator</span>
            </div>
          </div>
        </main>

        <section className="ps-workspaces" aria-labelledby="ps-workspaces-title">
          <div className="ps-workspaces-head">
            <span className="ps-label">Choose your workspace</span>
            <h2 id="ps-workspaces-title">One railway journey. Two ways to get support.</h2>
          </div>
          <div className="ps-workspace-grid">
            <a className="ps-workspace" href="/overview">
              <span className="ps-workspace-code">01 / RAILSYNC</span>
              <strong>Plan and follow your journey</strong>
              <span>Find trains, check running status, station boards, PNR and fares.</span>
              <span className="ps-workspace-cta">Open RailSync {ARROW}</span>
            </a>
            <a className="ps-workspace ps-workspace-care" href="/railcare?train=12952">
              <span className="ps-workspace-code">02 / RAILCARE</span>
              <strong>Find support along the way</strong>
              <span>Explore station health, accessibility and passenger assistance for your route.</span>
              <span className="ps-workspace-cta">Open RailCare {ARROW}</span>
            </a>
          </div>
        </section>

        <div className="ps-entries">
          <span className="ps-label">Straight to</span>
          {ENTRIES.map((entry) => (
            <a key={entry.label} href={entry.href}>
              {entry.label} {ARROW}
            </a>
          ))}
        </div>

        <div className="ps-net">
          <div>
            <span className="v">13,240</span>
            <span className="k">Active trains</span>
          </div>
          <div>
            <span className="v">7,320</span>
            <span className="k">Stations</span>
          </div>
          <div>
            <span className="v">17</span>
            <span className="k">Zones</span>
          </div>
          <div>
            <span className="v">91.4%</span>
            <span className="k">Punctuality</span>
          </div>
        </div>

        <footer className="ps-foot">
          <span>RailSync · Demonstration project</span>
          <span>Verify journey details with the official source</span>
          <a href="/overview">Overview</a>
        </footer>
      </div>
    </div>
  );
}
