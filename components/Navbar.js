'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  Box,
  Calculator,
  Gauge,
  LayoutGrid,
  Menu,
  Moon,
  Search,
  ShoppingBag,
  Star,
  Sun,
  Ticket,
  TrainFront,
  UserRound,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { isAudioEnabled, playTrainHorn, toggleAudio } from '@/lib/audio-chime';
import { useTheme } from './ThemeProvider';
import { useCartStore } from '@/store/useCartStore';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/components/AuthProvider';
import WatchlistDrawer from './WatchlistDrawer';

const navItems = [
  { id: 'search', label: 'Find trains', icon: Search },
  { id: 'live', label: 'Running status', icon: Activity },
  { id: 'station-board', label: 'Station board', icon: LayoutGrid },
  { id: 'pnr', label: 'PNR status', icon: Ticket },
  { id: 'fare-calculator', label: 'Fares', icon: Calculator },
];

export default function Navbar({ activeTab, setActiveTab, onOpenApiKeyModal, onTrackTrain }) {
  const { theme, toggleTheme, mounted } = useTheme();
  const { user } = useAuth();
  const canOperate = user?.permissions?.includes('operations.view');
  const { setEmergencyDrawerOpen, watchlist, savedPnrs, language, cycleLanguage } = useApp();
  const { items: cartItems, setCartOpen } = useCartStore();
  const [apiConfigured, setApiConfigured] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isWatchlistOpen, setIsWatchlistOpen] = useState(false);
  const [audioActive, setAudioActive] = useState(true);
  const [depth3D, setDepth3D] = useState(true);

  useEffect(() => {
    setAudioActive(isAudioEnabled());
    try {
      setDepth3D(localStorage.getItem('railsync_3d') !== 'flat');
    } catch {}
    const controller = new AbortController();
    fetch('/api/config', { signal: controller.signal })
      .then((response) => response.json())
      .then((data) => setApiConfigured(Boolean(data.configured)))
      .catch(() => setApiConfigured(false));
    return () => controller.abort();
  }, []);

  const handleAudioToggle = () => {
    const enabled = toggleAudio();
    setAudioActive(enabled);
    // Turning sound on greets you with the classic twin-tone horn.
    if (enabled) playTrainHorn();
  };

  const handle3DToggle = () => {
    const next = !depth3D;
    setDepth3D(next);
    document.documentElement.setAttribute('data-rail-3d', next ? 'on' : 'flat');
    try {
      localStorage.setItem('railsync_3d', next ? 'on' : 'flat');
    } catch {}
  };

  const navigate = (tab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <header className="app-header">
      <div className="app-header-inner">
        <Link className="brand-mark" href="/" aria-label="RailSync brand home">
          <TrainFront size={21} strokeWidth={1.8} />
          <span>RailSync</span>
        </Link>

        <nav className="primary-nav" aria-label="Main navigation">
          <button type="button" className={`nav-link ${activeTab === 'home' ? 'is-active' : ''}`} aria-current={activeTab === 'home' ? 'page' : undefined} onClick={() => navigate('home')}>Overview</button>
          <Link className="nav-link landing-nav-link" href="/">Brand home</Link>
          {navItems.map(({ id, label }) => (
            <button type="button" key={id} className={`nav-link ${activeTab === id ? 'is-active' : ''}`} aria-current={activeTab === id ? 'page' : undefined} onClick={() => navigate(id)}>
              {label}
            </button>
          ))}
          <Link className="nav-link" href="/railcare">RailCare</Link>
          {canOperate ? (
            <Link className="nav-link" href="/operations">Operations</Link>
          ) : null}
        </nav>

        <div className="header-actions">
          <button type="button" className="source-button" onClick={onOpenApiKeyModal} aria-label={apiConfigured ? 'RailKit provider key is configured. Open data settings.' : 'Sample data is active. Open data settings.'} title="Configure the RailKit data provider">
            <span className={`source-dot ${apiConfigured ? 'is-configured' : ''}`} />
            <span className="source-label-desktop">{apiConfigured ? 'Provider key set' : 'Sample data'}</span>
            <span className="source-label-mobile">{apiConfigured ? 'Key set' : 'Sample'}</span>
          </button>
          <button type="button" className="header-icon-button audio-button" onClick={handleAudioToggle} aria-label={audioActive ? 'Mute railway announcements' : 'Enable railway announcements'} title={audioActive ? 'Mute railway announcements' : 'Enable railway announcements'}>
            {audioActive ? <Volume2 size={17} /> : <VolumeX size={17} />}
          </button>
          <button type="button" className="language-button" onClick={cycleLanguage} aria-label={`Announcement language: ${language}`} title="Change announcement language">
            {language}
          </button>
          <button type="button" className="header-icon-button" onClick={() => setIsWatchlistOpen(true)} aria-label={`Saved items: ${watchlist.length + savedPnrs.length}`} title="Saved trains and PNRs">
            <Star size={17} />
            {(watchlist.length + savedPnrs.length) > 0 && <span className="header-count">{watchlist.length + savedPnrs.length}</span>}
          </button>
          <button type="button" className="header-icon-button" onClick={() => setCartOpen(true)} aria-label={`Journey cart: ${cartItems.length} items`} title="Journey cart">
            <ShoppingBag size={17} />
            {cartItems.length > 0 && <span className="header-count">{cartItems.length}</span>}
          </button>
          <button type="button" className={`header-icon-button depth-3d-button${depth3D ? ' is-on' : ''}`} onClick={handle3DToggle} aria-label={depth3D ? 'Switch to flat timetable mode' : 'Enable 3D spatial depth'} title={depth3D ? '3D spatial depth: ON' : '3D spatial depth: OFF'} aria-pressed={depth3D}>
            <Box size={16} />
            <span className="depth-3d-tag">3D</span>
          </button>
          <button type="button" className="header-icon-button theme-button" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} title="Change color theme">
            {mounted && theme === 'dark' ? <Moon size={17} /> : <Sun size={17} />}
          </button>
          <button type="button" className="emergency-button" onClick={() => setEmergencyDrawerOpen(true)} title="RailMadad emergency helpline">
            139 <span>Help</span>
          </button>
          <Link className="header-icon-button account-button" href={user ? '/account' : '/login'} aria-label={user ? `Account for ${user.fullName}` : 'Sign in'} title={user ? 'Your account' : 'Sign in'}>
            <UserRound size={17} />
          </Link>
          <button type="button" className="mobile-menu-button" onClick={() => setMobileMenuOpen((open) => !open)} aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={mobileMenuOpen}>
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="mobile-nav-panel">
          <button type="button" className={`nav-link ${activeTab === 'home' ? 'is-active' : ''}`} aria-current={activeTab === 'home' ? 'page' : undefined} onClick={() => navigate('home')}>Overview</button>
          <a className="nav-link landing-nav-link" href="/welcome" onClick={() => setMobileMenuOpen(false)}>Welcome</a>
          {navItems.map(({ id, label, icon: Icon }) => (
            <button type="button" key={id} className={`nav-link ${activeTab === id ? 'is-active' : ''}`} aria-current={activeTab === id ? 'page' : undefined} onClick={() => navigate(id)}>
              <Icon size={16} />{label}
            </button>
          ))}
          <Link className="nav-link" href="/railcare" onClick={() => setMobileMenuOpen(false)}>
            <Activity size={16} />RailCare
          </Link>
          {canOperate ? (
            <Link className="nav-link" href="/operations" onClick={() => setMobileMenuOpen(false)}>
              <Gauge size={16} />Operations
            </Link>
          ) : null}
          <Link className="nav-link" href={user ? '/account' : '/login'} onClick={() => setMobileMenuOpen(false)}>
            <UserRound size={16} />{user ? 'Account' : 'Sign in'}
          </Link>
          <button type="button" className="mobile-control-button" onClick={handleAudioToggle}>
            {audioActive ? <Volume2 size={16} /> : <VolumeX size={16} />}
            {audioActive ? 'Mute announcements' : 'Enable announcements'}
          </button>
          <button type="button" className="mobile-control-button" onClick={() => setEmergencyDrawerOpen(true)}>
            139 · RailMadad help
          </button>
          <button type="button" className="mobile-language-button" onClick={cycleLanguage}>Announcements: {language}</button>
        </div>
      )}

      <WatchlistDrawer
        isOpen={isWatchlistOpen}
        onClose={() => setIsWatchlistOpen(false)}
        onTrackTrain={onTrackTrain}
        onNavigate={setActiveTab}
      />
    </header>
  );
}
