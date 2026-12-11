import Link from 'next/link';
import PageShell from '@/components/PageShell';
import { requirePermission } from '@/lib/auth/authorize';
import { getCurrentUser } from '@/lib/auth/session';
import { listAuditEvents } from '@/lib/auth/user';
import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Audit log',
  description: 'Role and authentication events recorded by RailSync.',
};

export default async function AdminAuditPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/admin/audit');
  await requirePermission(user, 'admin.audit.read', '/admin/audit');

  const events = await listAuditEvents({ limit: 100 });

  return (
    <PageShell user={user}>
      <div className="site-page sr-shell">
        <header className="site-page-head admin-audit-head">
          <div>
            <span className="sr-label">Administration · audit trail</span>
            <h1>Audit log</h1>
            <p>Authentication and role changes recorded in MySQL.</p>
          </div>
          <div className="rc-page-meta">
            <Link className="sr-textbtn" href="/admin/railcare?tab=audit">
              RailCare audit
            </Link>
            <Link className="rail-btn-secondary text-xs" href="/admin/users">
              Back to users
            </Link>
          </div>
        </header>

        <div className="admin-table-wrap">
          <table className="admin-table admin-audit-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Actor</th>
                <th>Action</th>
                <th>Target</th>
              </tr>
            </thead>
            <tbody>
              {events.map((event) => (
                <tr key={event.audit_id}>
                  <td data-label="Time" className="admin-mono">{String(event.created_at).slice(0, 19)}</td>
                  <td data-label="Actor">{event.actor_email}</td>
                  <td data-label="Action" className="admin-mono">{event.action}</td>
                  <td data-label="Target">{event.target_type || '—'} {event.target_id ? `· ${event.target_id}` : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {events.length === 0 ? <p className="account-empty">No audit events yet.</p> : null}
      </div>
    </PageShell>
  );
}
