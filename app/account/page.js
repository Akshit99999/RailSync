import PageShell from '@/components/PageShell';
import AccountPanel from '@/components/auth/AccountPanel';
import { getCurrentUser } from '@/lib/auth/session';
import { redirect } from 'next/navigation';
import { listSavedPnrs, listSavedTrains } from '@/lib/auth/saved';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Account',
  description: 'Your RailSync passenger record, role, and saved journey data.',
};

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/account');

  const [trains, pnrs] = await Promise.all([
    listSavedTrains(user.userId),
    listSavedPnrs(user.userId),
  ]);

  return (
    <PageShell user={user}>
      <div className="site-page sr-shell">
        <AccountPanel user={user} initialTrains={trains} initialPnrs={pnrs} />
      </div>
    </PageShell>
  );
}
