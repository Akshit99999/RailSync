import Link from 'next/link';
import { AlertTriangle, LogIn } from 'lucide-react';
import PageShell from '@/components/PageShell';
import ReportForm from '@/components/railcare/ReportForm';
import { getCurrentUser } from '@/lib/auth/session';
import { listFacilityOptions, listStationOptions } from '@/lib/railcare/facilities';
import { isFacilityId, normalizeText } from '@/lib/railcare/validation';
import { isStationCode, normalizeStationCode } from '@/lib/validation';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Report a facility issue',
  description:
    'Report a missing, unavailable, or incorrectly described RailCare facility for operator review.',
};

export default async function NewRailCareReportPage({ searchParams }) {
  const params = await searchParams;
  const requestedStation = normalizeStationCode(params.station);
  const requestedFacility = normalizeText(params.facility, 40);

  let user = null;
  try {
    user = await getCurrentUser();
  } catch {
    user = null;
  }

  const nextPath = `/railcare/reports/new${
    isStationCode(requestedStation) ? `?station=${encodeURIComponent(requestedStation)}` : ''
  }${
    requestedFacility ? `${isStationCode(requestedStation) ? '&' : '?'}facility=${encodeURIComponent(requestedFacility)}` : ''
  }`;

  if (!user) {
    return (
      <PageShell user={null}>
        <div className="site-page rc-page">
          <header className="site-page-head rc-page-head">
            <span className="sr-label">RailCare · signed-in action</span>
            <h1>Report a facility issue</h1>
            <p>
              Reports are linked to your account so an operator can follow up and you can
              see the review status.
            </p>
          </header>
          <section className="rc-panel rc-signin-gate">
            <AlertTriangle size={20} aria-hidden="true" />
            <h2>Sign in to submit a report</h2>
            <p>
              Public browsing stays open. A signed-in account is required to submit a
              report; the report is marked unverified until an operator reviews it.
            </p>
            <Link className="rail-btn-primary" href={`/login?next=${encodeURIComponent(nextPath)}`}>
              <LogIn size={15} aria-hidden="true" /> Sign in to report
            </Link>
            <Link className="sr-textbtn" href="/railcare">
              Back to journey support
            </Link>
          </section>
        </div>
      </PageShell>
    );
  }

  const [stations, facilities] = await Promise.all([
    listStationOptions(),
    listFacilityOptions(),
  ]);
  const initialFacility = isFacilityId(requestedFacility)
    ? facilities.find((facility) => facility.id === requestedFacility) || null
    : null;
  const initialStation = isStationCode(requestedStation)
    ? requestedStation
    : initialFacility?.stationCode || '';

  return (
    <PageShell user={user}>
      <div className="site-page rc-page">
        <nav className="rc-breadcrumb" aria-label="Breadcrumb">
          <Link href="/railcare">RailCare</Link>
          <span>/</span>
          <Link href="/railcare/reports">My reports</Link>
          <span>/</span>
          <span>New report</span>
        </nav>

        <header className="site-page-head rc-page-head">
          <span className="sr-label">RailCare · facility report</span>
          <h1>Report a facility issue</h1>
          <p>
            Tell us what you saw. A report is not a verification and is not sent to railway
            staff by this demo.
          </p>
        </header>

        <section className="rc-panel">
          <div className="rc-panel-head">
            <div>
              <span className="sr-label">Unverified report</span>
              <h2>What happens next</h2>
            </div>
          </div>
          <p className="rc-panel-sub">
            An operator reviews the report and may update the facility record. You will see
            the status in My reports. A report never changes a public record on its own.
          </p>
          <ReportForm
            stations={stations}
            facilities={facilities}
            initialStation={initialStation}
            initialFacility={initialFacility}
          />
        </section>
      </div>
    </PageShell>
  );
}
