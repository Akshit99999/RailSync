import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';

export const metadata = {
  title: 'Access denied',
  description: 'This RailSync area requires a different account role.',
};

export default function AccessDeniedPage() {
  return (
    <main className="app-shell min-h-screen flex items-center justify-center px-4 py-16">
      <div className="station-signboard access-denied-panel">
        <span className="access-denied-signal"><ShieldAlert size={16} aria-hidden="true" /> NO LINE CLEAR</span>
        <h1>This desk is outside your role.</h1>
        <p>
          Your account is signed in, but it does not have permission for this area.
          Ask an administrator to review your role if this is unexpected.
        </p>
        <div className="access-denied-actions">
          <Link className="rail-btn-primary text-xs" href="/account">Open account</Link>
          <Link className="rail-btn-secondary text-xs" href="/overview">Back to tools</Link>
        </div>
      </div>
    </main>
  );
}
