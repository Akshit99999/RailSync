import Link from 'next/link';
import { FileWarning } from 'lucide-react';
import PageShell from '@/components/PageShell';
import ControlDashboard from '@/components/ControlDashboard';
import { requirePermission } from '@/lib/auth/authorize';
import { getCurrentUser } from '@/lib/auth/session';
import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Operations desk',
  description: 'Role-protected sample network operations for RailSync operators.',
};

export default async function OperationsPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/operations');
  await requirePermission(user, 'operations.view', '/operations');

  return (
    <PageShell user={user}>
      <div className="site-page sr-shell">
        <header className="site-page-head">
          <span className="sr-label">Operations · restricted</span>
          <h1>Network operations desk</h1>
          <p>Sample telemetry for operators. This is not a live railway operations feed.</p>
          <div className="rc-page-meta">
            <Link className="sr-textbtn" href="/operations/railcare">
              <FileWarning size={14} aria-hidden="true" /> RailCare report queue
            </Link>
          </div>
        </header>
        <ControlDashboard />
      </div>
    </PageShell>
  );
}
