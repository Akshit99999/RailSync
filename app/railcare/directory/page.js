import Link from 'next/link';
import { Flag } from 'lucide-react';
import PageShell from '@/components/PageShell';
import FacilityDirectoryFilters from '@/components/railcare/FacilityDirectoryFilters';
import FacilityDirectoryTable from '@/components/railcare/FacilityDirectoryTable';
import RailCareTabs from '@/components/railcare/RailCareTabs';
import StationDirectoryTable from '@/components/railcare/StationDirectoryTable';
import { getCurrentUser } from '@/lib/auth/session';
import { listFacilities, listStationsWithSupport } from '@/lib/railcare/facilities';
import { normalizeFilters, parsePage } from '@/lib/railcare/validation';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Station and facility directory',
  description:
    'Search RailCare medical rooms, first aid, help desks, lifts, ramps, accessible toilets, wheelchair assistance, and station support.',
};

export default async function RailCareDirectoryPage({ searchParams }) {
  const params = await searchParams;
  const view = params.view === 'stations' ? 'stations' : 'facilities';
  const filters = normalizeFilters(params);
  const page = parsePage(params.page);

  let user = null;
  try {
    user = await getCurrentUser();
  } catch {
    user = null;
  }

  let result = null;
  try {
    result =
      view === 'stations'
        ? await listStationsWithSupport({ q: filters.q, page })
        : await listFacilities({ ...filters, page });
  } catch (error) {
    console.error('RailCare directory failed:', error);
  }

  const tabs = [
    { id: 'facilities', label: 'Facilities', href: `/railcare/directory?view=facilities${filters.q ? `&q=${encodeURIComponent(filters.q)}` : ''}` },
    { id: 'stations', label: 'Stations', href: `/railcare/directory?view=stations${filters.q ? `&q=${encodeURIComponent(filters.q)}` : ''}` },
  ];

  return (
    <PageShell user={user}>
      <div className="site-page rc-page">
        <header className="site-page-head rc-page-head">
          <span className="sr-label">RailCare · public directory</span>
          <h1>Station directory</h1>
          <p>
            Search medical rooms, first aid points, help desks, lifts, ramps, accessible
            toilets, wheelchair assistance, and other passenger services.
          </p>
          <div className="rc-page-meta">
            <span>Public browsing</span>
            <span>Source and verification shown on every record</span>
            <Link className="sr-textbtn" href="/railcare?train=12952">
              Back to journey support
            </Link>
            <Link className="sr-textbtn" href="/railcare/reports/new">
              <Flag size={13} aria-hidden="true" /> Report an issue
            </Link>
          </div>
        </header>

        <RailCareTabs />

        <nav className="rc-tabs rc-tabs-view" aria-label="Directory view">
          {tabs.map((tab) => (
            <Link
              key={tab.id}
              href={tab.href}
              className={view === tab.id ? 'is-active' : undefined}
              aria-current={view === tab.id ? 'page' : undefined}
            >
              {tab.label}
            </Link>
          ))}
        </nav>

        {view === 'stations' ? (
          <>
            <form className="rc-station-search" action="/railcare/directory" method="get">
              <input type="hidden" name="view" value="stations" />
              <label className="rc-field rc-field-wide">
                <span className="sr-label">Find a station</span>
                <input
                  name="q"
                  defaultValue={filters.q}
                  placeholder="Station code, name, or state"
                  maxLength={100}
                />
              </label>
              <button className="rail-btn-primary" type="submit">
                Search stations
              </button>
            </form>

            {result ? (
              <StationDirectoryTable
                stations={result.stations}
                q={filters.q}
                total={result.total}
                page={result.page}
                limit={result.limit}
              />
            ) : (
              <div className="rc-empty rc-error-panel">
                <strong>The station directory could not be loaded.</strong>
                <span>Try again shortly.</span>
              </div>
            )}
          </>
        ) : (
          <>
            <FacilityDirectoryFilters filters={filters} />
            {result ? (
              <FacilityDirectoryTable
                facilities={result.facilities}
                filters={filters}
                total={result.total}
                page={result.page}
                limit={result.limit}
              />
            ) : (
              <div className="rc-empty rc-error-panel">
                <strong>The facility directory could not be loaded.</strong>
                <span>Try again shortly.</span>
              </div>
            )}
          </>
        )}
      </div>
    </PageShell>
  );
}
