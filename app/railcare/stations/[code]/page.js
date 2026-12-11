import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Flag } from 'lucide-react';
import PageShell from '@/components/PageShell';
import BoardingGuidance from '@/components/railcare/BoardingGuidance';
import EmergencyContacts from '@/components/railcare/EmergencyContacts';
import StationSupportPanel from '@/components/railcare/StationSupportPanel';
import { getCurrentUser } from '@/lib/auth/session';
import { getStationSupport } from '@/lib/railcare/facilities';
import { isStationCode, normalizeStationCode } from '@/lib/validation';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Station support',
  description:
    'RailCare facilities, directions, sources, and verification state for a station.',
};

export default async function RailCareStationPage({ params, searchParams }) {
  const { code } = await params;
  const query = await searchParams;
  const stationCode = normalizeStationCode(code);

  if (!isStationCode(stationCode)) notFound();

  let user = null;
  try {
    user = await getCurrentUser();
  } catch {
    user = null;
  }

  let data = null;
  try {
    data = await getStationSupport(stationCode, {
      trainNumber: query.train || null,
      coachCode: query.coach || null,
    });
  } catch (error) {
    console.error('RailCare station page failed:', error);
  }

  if (!data) notFound();

  const journeyHref = query.train
    ? `/railcare?train=${query.train}&stop=${stationCode}${query.coach ? `&coach=${query.coach}` : ''}`
    : `/railcare?stop=${stationCode}`;

  return (
    <PageShell user={user}>
      <div className="site-page rc-page">
        <nav className="rc-breadcrumb" aria-label="Breadcrumb">
          <Link href={journeyHref}>
            <ArrowLeft size={13} aria-hidden="true" /> RailCare journey
          </Link>
          <span>/</span>
          <Link href="/railcare/directory">Station directory</Link>
          <span>/</span>
          <span>{stationCode}</span>
        </nav>

        <header className="site-page-head rc-page-head">
          <span className="sr-label">
            Station support · {data.station.zoneCode || 'Indian Railways'}
          </span>
          <h1>
            {data.station.name} <span className="rc-code rc-head-code">{stationCode}</span>
          </h1>
          <p>
            Facilities, platform or concourse directions, availability, source, and
            last-verified state. Missing records are shown as coverage gaps.
          </p>
          <div className="rc-page-meta">
            <span>{data.station.state}</span>
            <span>{data.facilities.length} active listings</span>
            <span>{data.sources.length} sources</span>
            <Link className="sr-textbtn" href={`/railcare/reports/new?station=${stationCode}`}>
              <Flag size={13} aria-hidden="true" /> Report an issue
            </Link>
          </div>
        </header>

        <div className="rc-station-layout">
          <StationSupportPanel
            station={data.station}
            facilities={data.facilities}
            coverage={data.coverage}
            coverageRecord={data.coverageRecord}
          />

          <aside className="rc-side" aria-label="Station help and boarding guidance">
            {query.train ? (
              <BoardingGuidance
                guide={data.boardingGuide}
                coach={query.coach || ''}
                stationName={data.station.name}
              />
            ) : null}

            <EmergencyContacts compact />

            <section className="rc-side-panel rc-source-panel">
              <span className="sr-label">Source and freshness</span>
              <p>
                Every row carries its own source and verification state. A sample source
                does not become verified because it appears here.
              </p>
              <p>
                Last verified dates are shown only where an operator has actually
                verified the record.
              </p>
              <Link className="sr-textbtn" href="/railcare/directory">
                Browse the facility directory
              </Link>
            </section>
          </aside>
        </div>
      </div>
    </PageShell>
  );
}
