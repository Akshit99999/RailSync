import Link from 'next/link';
import { ShieldCheck, TrainFront } from 'lucide-react';
import ThemeToggleButton from '@/components/ThemeToggleButton';

export default function AuthShell({ mode = 'login', children }) {
  const isRegister = mode === 'register';

  return (
    <div className="app-shell auth-shell">
      <div className="auth-frame">
        <header className="auth-top">
          <Link className="brand-mark" href="/" aria-label="RailSync brand home">
            <TrainFront size={21} strokeWidth={1.8} />
            <span>RailSync</span>
          </Link>
          <div className="auth-top-actions">
            <Link className="auth-back" href="/overview">Back to tools</Link>
            <ThemeToggleButton />
          </div>
        </header>

        <main className="auth-grid">
          <section className="auth-copy" aria-labelledby="auth-title">
            <span className="sr-label">Passenger access · Indian Railways</span>
            <h1 id="auth-title">
              {isRegister ? 'Create your RailSync account.' : 'Sign in to your journey desk.'}
            </h1>
            <p>
              Keep saved trains and PNRs with your account. Public timetables and sample tools
              stay available without signing in.
            </p>

            <div className="auth-route" aria-hidden="true">
              <div className="auth-route-line" />
              <span className="auth-route-node start">NDLS</span>
              <span className="auth-route-node mid">KOTA</span>
              <span className="auth-route-node mid">RTM</span>
              <span className="auth-route-node end">MMCT</span>
            </div>

            <div className="auth-record">
              <div>
                <span className="sr-label">Session</span>
                <strong>MySQL · 7 days</strong>
              </div>
              <div>
                <span className="sr-label">Access</span>
                <strong>Passenger first</strong>
              </div>
              <div>
                <span className="sr-label">Provider</span>
                <strong>Server only</strong>
              </div>
            </div>

            <p className="auth-security">
              <ShieldCheck size={14} aria-hidden="true" />
              Passwords are hashed. Session tokens never appear in the browser.
            </p>
          </section>

          <section className="auth-panel station-signboard" aria-label={isRegister ? 'Create account' : 'Sign in'}>
            <div className="auth-panel-head">
              <span className="sr-label">{isRegister ? 'New passenger record' : 'Existing passenger record'}</span>
              <span className="auth-panel-code">{isRegister ? 'REG · 02' : 'AUTH · 01'}</span>
            </div>
            {children}
          </section>
        </main>

        <footer className="auth-foot">
          <span>RailSync · Demonstration project</span>
          <span>Sample railway data · verify with the official source</span>
        </footer>
      </div>
    </div>
  );
}
