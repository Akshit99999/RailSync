'use client';

import Link from 'next/link';
import { Suspense, useState, useSyncExternalStore } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import {
  BookOpenCheck,
  Box,
  Compass,
  FileText,
  Gauge,
  HeartPulse,
  LogIn,
  MapPin,
  Menu,
  ShieldCheck,
  SlidersHorizontal,
  TrainFront,
  UserRound,
  X,
} from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { useApp } from '@/context/AppContext';
import RoleBadge from '@/components/auth/RoleBadge';
import UiLanguageButton from '@/components/UiLanguageButton';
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

const RAILCARE_LINKS = [
  { href: '/railcare', labelKey: 'rc.tab.journey', Icon: Compass, exact: true },
  { href: '/railcare/directory', labelKey: 'rc.tab.stations', Icon: MapPin },
  { href: '/railcare/health', labelKey: 'rc.tab.health', Icon: BookOpenCheck },
  { href: '/railcare/reports', labelKey: 'rc.tab.reports', Icon: FileText },
  { href: '/railcare/preferences', labelKey: 'rc.tab.preferences', Icon: SlidersHorizontal },
];

function isNavActive(pathname, href, exact = false) {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function RailCareNavLinks({
  pathname,
  canReviewCare,
  canAdminCare,
  mobile = false,
  onNavigate,
}) {
  const { t } = useApp();
  const params = useSearchParams();
  const journeyParams = new URLSearchParams();
  ['train', 'date', 'coach', 'stop'].forEach((key) => {
    const value = params.get(key);
    if (value) journeyParams.set(key, value);
  });
  const query = journeyParams.toString();
  const iconSize = mobile ? 16 : 14;

  return (
    <>
      <Link className="nav-link" href="/overview" onClick={onNavigate}>
        {mobile ? <TrainFront size={iconSize} aria-hidden="true" /> : null}
        RailSync
      </Link>
      {RAILCARE_LINKS.map(({ href, labelKey, Icon, exact }) => {
        const active = isNavActive(pathname, href, exact);
        const target = query ? `${href}?${query}` : href;
        return (
          <Link
            key={href}
            className={`nav-link${active ? ' is-active' : ''}`}
            href={target}
            aria-current={active ? 'page' : undefined}
            onClick={onNavigate}
          >
            {mobile ? <Icon size={iconSize} aria-hidden="true" /> : null}
            {t(labelKey)}
          </Link>
        );
      })}
      {canReviewCare ? (
        <Link
          className={`nav-link${isNavActive(pathname, '/operations/railcare') ? ' is-active' : ''}`}
          href="/operations/railcare"
          onClick={onNavigate}
        >
          <Gauge size={iconSize} aria-hidden="true" /> {t('nav.review')}
        </Link>
      ) : null}
      {canAdminCare ? (
        <Link
          className={`nav-link${isNavActive(pathname, '/admin/railcare') ? ' is-active' : ''}`}
          href="/admin/railcare"
          onClick={onNavigate}
        >
          <ShieldCheck size={iconSize} aria-hidden="true" /> {t('nav.careAdmin')}
        </Link>
      ) : null}
    </>
  );
}

function RailCareNavFallback({ mobile = false }) {
  const { t } = useApp();
  return (
    <>
      <Link className="nav-link" href="/overview">
        RailSync
      </Link>
      {RAILCARE_LINKS.map(({ href, labelKey, Icon }) => (
        <Link key={href} className="nav-link" href={href}>
          {mobile ? <Icon size={16} aria-hidden="true" /> : null}
          {t(labelKey)}
        </Link>
      ))}
    </>
  );
}

export default function SiteChrome({ user: serverUser = null, children }) {
  const pathname = usePathname() || '';
  const { user: clientUser } = useAuth();
  const { setEmergencyDrawerOpen, t } = useApp();
  const user = clientUser || serverUser;
  const canOperate = user?.permissions?.includes('operations.view');
  const canAdmin = user?.permissions?.includes('admin.users.read');
  const canReviewCare = user?.permissions?.includes('railcare.reports.review');
  const canAdminCare = user?.permissions?.includes('railcare.facilities.manage');
  const isRailCare =
    pathname === '/railcare' ||
    pathname.startsWith('/railcare/') ||
    pathname.startsWith('/operations/railcare') ||
    pathname.startsWith('/admin/railcare');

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

  const renderStandardLinks = (mobile = false) => (
    <>
      <Link
        className={`nav-link${isNavActive(pathname, '/overview') ? ' is-active' : ''}`}
        href="/overview"
        onClick={mobile ? closeMobileNav : undefined}
      >
        {t('nav.overview')}
      </Link>
      <Link
        className={`nav-link${isNavActive(pathname, '/welcome') ? ' is-active' : ''}`}
        href="/welcome"
        onClick={mobile ? closeMobileNav : undefined}
      >
        {t('nav.welcome')}
      </Link>
      <Link
        className={`nav-link${isRailCare ? ' is-active' : ''}`}
        href="/railcare"
        onClick={mobile ? closeMobileNav : undefined}
      >
        <HeartPulse size={mobile ? 16 : 14} aria-hidden="true" /> {t('nav.railcare')}
      </Link>
      {canOperate ? (
        <Link
          className={`nav-link${isNavActive(pathname, '/operations') ? ' is-active' : ''}`}
          href="/operations"
          onClick={mobile ? closeMobileNav : undefined}
        >
          <Gauge size={mobile ? 16 : 14} aria-hidden="true" /> {t('nav.operations')}
        </Link>
      ) : null}
      {canAdmin ? (
        <Link
          className={`nav-link${isNavActive(pathname, '/admin') ? ' is-active' : ''}`}
          href="/admin/users"
          onClick={mobile ? closeMobileNav : undefined}
        >
          <ShieldCheck size={mobile ? 16 : 14} aria-hidden="true" /> {t('nav.admin')}
        </Link>
      ) : null}
    </>
  );

  return (
    <div className="app-shell min-h-screen flex flex-col">
      <RailwayScene3D />
      <header className="app-header">
        <div className="app-header-inner">
          <Link
            className="brand-mark"
            href={isRailCare ? '/railcare' : '/'}
            aria-label={isRailCare ? 'RailCare home' : 'RailSync brand home'}
          >
            {isRailCare ? (
              <HeartPulse size={21} strokeWidth={1.8} />
            ) : (
              <TrainFront size={21} strokeWidth={1.8} />
            )}
            <span>{isRailCare ? 'RailCare' : 'RailSync'}</span>
          </Link>

          <nav
            className="primary-nav site-nav"
            aria-label={isRailCare ? 'RailCare navigation' : 'Main navigation'}
          >
            {isRailCare ? (
              <Suspense fallback={<RailCareNavFallback />}>
                <RailCareNavLinks
                  pathname={pathname}
                  canReviewCare={canReviewCare}
                  canAdminCare={canAdminCare}
                />
              </Suspense>
            ) : (
              renderStandardLinks(false)
            )}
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
            <UiLanguageButton />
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
              <Link className="source-button" href="/login" aria-label={t('nav.signIn')}>
                <LogIn size={15} aria-hidden="true" />
                <span className="source-label-desktop">{t('nav.signIn')}</span>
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
            {isRailCare ? (
              <Suspense fallback={<RailCareNavFallback mobile />}>
                <RailCareNavLinks
                  pathname={pathname}
                  canReviewCare={canReviewCare}
                  canAdminCare={canAdminCare}
                  mobile
                  onNavigate={closeMobileNav}
                />
              </Suspense>
            ) : (
              renderStandardLinks(true)
            )}
            <button
              type="button"
              className="nav-link"
              onClick={() => {
                closeMobileNav();
                setEmergencyDrawerOpen(true);
              }}
            >
              139 {t('header.help')}
            </button>
          </div>
        ) : null}
      </header>

      <main className="app-main site-main">{children}</main>

      <footer className="app-footer">
        <div className="app-footer-inner">
          <span>{isRailCare ? 'RailCare' : 'RailSync'}</span>
          <span>
            {isRailCare ? t('site.taglineRailCare') : t('site.taglineRailSync')}
          </span>
          <span>{t('site.demoNote')}</span>
          <Link href="/">{t('nav.brandHome')}</Link>
        </div>
      </footer>

      <EmergencyDrawer />
    </div>
  );
}
