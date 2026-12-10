'use client';

import Link from 'next/link';
import { Gauge, LogIn, ShieldCheck, TrainFront, UserRound } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import RoleBadge from '@/components/auth/RoleBadge';
import ThemeToggleButton from '@/components/ThemeToggleButton';
import RailwayScene3D from '@/components/RailwayScene3D';

export default function SiteChrome({ user: serverUser = null, children }) {
  const { user: clientUser } = useAuth();
  const user = clientUser || serverUser;
  const canOperate = user?.permissions?.includes('operations.view');
  const canAdmin = user?.permissions?.includes('admin.users.read');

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
            <ThemeToggleButton />
            {user ? (
              <Link className="account-chip" href="/account" aria-label={`Account for ${user.fullName}`}>
                <UserRound size={16} aria-hidden="true" />
                <span className="account-chip-name">{user.fullName}</span>
                <RoleBadge role={user.role} className="account-chip-role" />
              </Link>
            ) : (
              <Link className="source-button" href="/login">
                <LogIn size={15} aria-hidden="true" />
                <span>Sign in</span>
              </Link>
            )}
          </div>
        </div>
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
    </div>
  );
}
