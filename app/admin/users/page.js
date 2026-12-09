import PageShell from '@/components/PageShell';
import AdminUsersClient from '@/components/admin/AdminUsersClient';
import { requirePermission } from '@/lib/auth/authorize';
import { getCurrentUser } from '@/lib/auth/session';
import { listUsers } from '@/lib/auth/user';
import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Users',
  description: 'Role-based access control for RailSync accounts.',
};

export default async function AdminUsersPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/admin/users');
  await requirePermission(user, 'admin.users.read', '/admin/users');

  const result = await listUsers({ limit: 50 });

  return (
    <PageShell user={user}>
      <div className="site-page sr-shell">
        <AdminUsersClient
          initialUsers={result.users}
          initialTotal={result.total}
          actorId={user.userId}
        />
      </div>
    </PageShell>
  );
}
