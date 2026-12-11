import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import PageShell from '@/components/PageShell';
import PreferencesForm from '@/components/railcare/PreferencesForm';
import { getCurrentUser } from '@/lib/auth/session';
import { getPreferences } from '@/lib/railcare/preferences';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Accessibility preferences',
  description:
    'Private accessibility and assistance preferences used to highlight relevant RailCare facilities.',
};

export default async function RailCarePreferencesPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/railcare/preferences');

  const preferences = await getPreferences(user.userId);

  return (
    <PageShell user={user}>
      <div className="site-page rc-page">
        <nav className="rc-breadcrumb" aria-label="Breadcrumb">
          <Link href="/railcare">
            <ArrowLeft size={13} aria-hidden="true" /> RailCare
          </Link>
          <span>/</span>
          <span>Preferences</span>
        </nav>

        <header className="site-page-head rc-page-head">
          <span className="sr-label">RailCare · private account setting</span>
          <h1>Accessibility preferences</h1>
          <p>
            RailCare uses these to mark matching facilities with{' '}
            <span className="rc-for-you-inline">For you</span> along your journey. Other
            facilities stay visible; nothing is hidden.
          </p>
        </header>

        <section className="rc-panel">
          <div className="rc-panel-head">
            <div>
              <span className="sr-label">Saved to your account</span>
              <h2>What helps you travel</h2>
            </div>
            {preferences.saved ? (
              <span className="rc-coverage rc-coverage-grey">Preferences saved</span>
            ) : (
              <span className="rc-coverage rc-coverage-grey">No preferences saved</span>
            )}
          </div>
          <p className="rc-panel-sub">
            Changing these highlights different facilities. It does not book assistance and
            does not change any station record.
          </p>
          <PreferencesForm initialPreferences={preferences} />
        </section>

        <section className="rc-prefs-help">
          <span className="sr-label">Next steps</span>
          <p>
            Open a journey to see matches along the route, then use the checklist and
            quick-help card for the day of travel.
          </p>
          <div className="rc-error-actions">
            <Link className="rail-btn-secondary" href="/railcare?train=12952">
              Open a sample journey
            </Link>
            <Link className="sr-textbtn" href="/railcare/health">
              Travel-health library
            </Link>
          </div>
        </section>
      </div>
    </PageShell>
  );
}
