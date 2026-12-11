'use client';

import Link from 'next/link';
import { useState, useSyncExternalStore } from 'react';
import {
  Box,
  Gauge,
  HeartPulse,
  LogIn,
  Menu,
  ShieldCheck,
  TrainFront,
  UserRound,
  X,
} from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { useApp } from '@/context/AppContext';
import RoleBadge from '@/components/auth/RoleBadge';
import ThemeToggleButton from '@/components/ThemeToggleButton';
import RailwayScene3D from '@/components/RailwayScene3D';
import EmergencyDrawer from '@/components/EmergencyDrawer';

let depthCache = null;
function readDepthPreference() {
  if (depthCache) return depthCache;
  try {
    depthCache = localStorage.getItem('railsync_3d') === 'flat' ? 'flat' : 'on';
  } catch {
    depthCache = 'on';
  }
  return depthCache;
}
function subscribeDepth(listener) {
  const onChange = () => {
    depthCache = null;
    listener();
  };
  window.addEventListener('storage', onChange);
  window.addEventListener('railsync-3d', onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener('railsync-3d', onChange);
  };
}

export default function SiteChrome({ user: serverUser = null, children }) {
  const { user: clientUser } = useAuth();
  const { setEmergencyDrawerOpen } = useApp();
  const user = clientUser || serverUser;
  const canOperate = user?.permissions?.includes('operations.view');
  const canAdmin = user?.permissions?.includes('admin.users.read');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const depth = useSyncExternalStore(subscribeDepth, readDepthPreference, () => 'on');
  const depth3D = depth === 'on';
  const closeMobileNav = () => setMobileNavOpen(false);

  const toggle3D = () => {
    const next = depth3D ? 'flat' : 'on';
    depthCache = next;
    document.documentElement.setAttribute('data-rail-3d', next);
    try {
      localStorage.setItem('railsync_3d', next);
    } catch {}
    window.dispatchEvent(new Event('railsync-3d'));
  };

  return (
    <div className="app-shell min-h-screen flex flex-col">
      <RailwayScene3D />
      <header className="app-header">
        <div className="app-header-inner">
          <Link className="brand-mark" href="/" aria-label="RailSync brand home">
            <TrainFront size={21} strokeWidth={1.8} />
            <span>RailSync</span>
          </Link>

          <nav className="primary-nav site-nav" aria-label="Main navigation">
            <Link className="nav-link" href="/overview">Overview</Link>
            <Link className="nav-link" href="/welcome">Welcome</Link>
            <Link className="nav-link" href="/railcare">
              <HeartPulse size={14} aria-hidden="true" /> RailCare
            </Link>
            {canOperate ? (
              <Link className="nav-link" href="/operations">
                <Gauge size={14} aria-hidden="true" /> Operations
              </Link>
            ) : null}
            {canAdmin ? (
              <Link className="nav-link" href="/admin/users">
                <ShieldCheck size={14} aria-hidden="true" /> Admin
              </Link>
            ) : null}
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className={`header-icon-button depth-3d-button${depth3D ? ' is-on' : ''}`}
              onClick={toggle3D}
              aria-label={depth3D ? 'Switch to flat timetable mode' : 'Enable 3D spatial depth'}
              title={depth3D ? '3D spatial depth: ON' : '3D spatial depth: OFF'}
              aria-pressed={depth3D}
            >
              <Box size={16} />
              <span className="depth-3d-tag">3D</span>
            </button>
            <ThemeToggleButton />
            <button
              type="button"
              className="emergency-button"
              onClick={() => setEmergencyDrawerOpen(true)}
              title="RailMadad emergency helpline"
            >
              139 <span>Help</span>
            </button>
            {user ? (
              <Link className="account-chip" href="/account" aria-label={`Account for ${user.fullName}`}>
                <UserRound size={16} aria-hidden="true" />
                <span className="account-chip-name">{user.fullName}</span>
                <RoleBadge role={user.role} className="account-chip-role" />
              </Link>
            ) : (
              <Link className="source-button" href="/login" aria-label="Sign in">
                <LogIn size={15} aria-hidden="true" />
                <span className="source-label-desktop">Sign in</span>
              </Link>
            )}
            <button
              type="button"
              className="mobile-menu-button"
              onClick={() => setMobileNavOpen((open) => !open)}
              aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileNavOpen}
            >
              {mobileNavOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {mobileNavOpen ? (
          <div className="mobile-nav-panel">
            <Link className="nav-link" href="/overview" onClick={closeMobileNav}>
              Overview
            </Link>
            <Link className="nav-link" href="/welcome" onClick={closeMobileNav}>
              Welcome
            </Link>
            <Link className="nav-link" href="/railcare" onClick={closeMobileNav}>
              <HeartPulse size={16} aria-hidden="true" /> RailCare
            </Link>
            {canOperate ? (
              <Link className="nav-link" href="/operations" onClick={closeMobileNav}>
                <Gauge size={16} aria-hidden="true" /> Operations
              </Link>
            ) : null}
            {canAdmin ? (
              <Link className="nav-link" href="/admin/users" onClick={closeMobileNav}>
                <ShieldCheck size={16} aria-hidden="true" /> Admin
              </Link>
            ) : null}
            <button
              type="button"
              className="nav-link"
              onClick={() => {
                closeMobileNav();
                setEmergencyDrawerOpen(true);
              }}
            >
              139 Help
            </button>
          </div>
        ) : null}
      </header>

      <main className="app-main site-main">{children}</main>

      <footer className="app-footer">
        <div className="app-footer-inner">
          <span>RailSync</span>
          <span>Railway information and journey tools</span>
          <span>Demonstration project · verify journey details with the official source</span>
          <Link href="/">Brand home</Link>
        </div>
      </footer>

      <EmergencyDrawer />
    </div>
  );
}
