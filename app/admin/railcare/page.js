import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import PageShell from '@/components/PageShell';
import AdminCoveragePanel from '@/components/railcare/AdminCoveragePanel';
import AdminFacilitiesPanel from '@/components/railcare/AdminFacilitiesPanel';
import AdminSourcesPanel from '@/components/railcare/AdminSourcesPanel';
import { hasPermission, PERMISSIONS, requirePermission } from '@/lib/auth/authorize';
import { getCurrentUser } from '@/lib/auth/session';
import {
  getOverview,
  listAdminFacilities,
  listCoverage,
  listModeration,
  listRailCareAudit,
  listSources,
} from '@/lib/railcare/admin';
import { listStationOptions } from '@/lib/railcare/facilities';
import { REPORT_STATUS_LABELS, REPORT_TYPE_LABELS } from '@/lib/railcare/constants';
import { formatDateTime } from '@/lib/railcare/format';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'RailCare administration',
  description: 'Facilities, sources, coverage, moderation, and audit for RailCare.',
};

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'facilities', label: 'Facilities' },
  { id: 'sources', label: 'Sources' },
  { id: 'coverage', label: 'Coverage' },
  { id: 'moderation', label: 'Moderation' },
  { id: 'audit', label: 'Audit' },
];

function TabLink({ tab, active }) {
  return (
    <Link
      href={tab.id === 'overview' ? '/admin/railcare' : `/admin/railcare?tab=${tab.id}`}
      className={active ? 'is-active' : undefined}
      aria-current={active ? 'page' : undefined}
    >
      {tab.label}
    </Link>
  );
}

export default async function AdminRailCarePage({ searchParams }) {
  const params = await searchParams;
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/admin/railcare');
  await requirePermission(user, PERMISSIONS.RAILCARE_FACILITIES_MANAGE, '/admin/railcare');

  const canAudit = hasPermission(user, PERMISSIONS.ADMIN_AUDIT_READ);
  const requestedTab = TABS.some((tab) => tab.id === params.tab) ? params.tab : 'overview';
  const tab = requestedTab === 'audit' && !canAudit ? 'overview' : requestedTab;

  let content = null;

  if (tab === 'overview') {
    const overview = await getOverview();
    content = (
      <>
        <div className="rc-admin-stats">
          <article className="rc-admin-stat">
            <span className="sr-label">Facilities</span>
            <strong>{overview.facilities.active}</strong>
            <p>
              {overview.facilities.verified} verified · {overview.facilities.unverified}{' '}
              unverified · {overview.facilities.sample} sample
            </p>
          </article>
          <article className="rc-admin-stat">
            <span className="sr-label">Assessed coverage</span>
            <strong>{overview.coverage.covered}</strong>
            <p>
              covered · {overview.coverage.partial} partial · {overview.coverage.notCovered}{' '}
              not covered
            </p>
          </article>
          <article className="rc-admin-stat">
            <span className="sr-label">Reports</span>
            <strong>{overview.reports.unverified}</strong>
            <p>
              awaiting review · {overview.reports.reviewing} reviewing ·{' '}
              {overview.reports.total} total
            </p>
          </article>
          <article className="rc-admin-stat">
            <span className="sr-label">Stale records</span>
            <strong>{overview.stale}</strong>
            <p>Active facilities with no verification in 180 days.</p>
          </article>
        </div>

        <section className="rc-admin-section">
          <div className="rc-admin-section-head">
            <div>
              <span className="sr-label">Recent RailCare activity</span>
              <h2>Audit trail</h2>
            </div>
            {canAudit ? (
              <Link className="sr-textbtn" href="/admin/railcare?tab=audit">
                Full audit
              </Link>
            ) : null}
          </div>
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
                {overview.recentAudit.map((event) => (
                  <tr key={event.id}>
                    <td data-label="Time" className="admin-mono">
                      {formatDateTime(event.createdAt) || event.createdAt}
                    </td>
                    <td data-label="Actor">{event.actorEmail}</td>
                    <td data-label="Action" className="admin-mono">{event.action}</td>
                    <td data-label="Target">
                      {event.targetType || '—'} {event.targetId ? `· ${event.targetId}` : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!overview.recentAudit.length ? (
            <p className="account-empty">No RailCare audit events yet.</p>
          ) : null}
        </section>
      </>
    );
  }

  if (tab === 'facilities') {
    const [result, sources, stations] = await Promise.all([
      listAdminFacilities({ active: 'active', page: 1 }),
      listSources(),
      listStationOptions(),
    ]);
    content = (
      <AdminFacilitiesPanel
        initialFacilities={result.facilities}
        initialTotal={result.total}
        initialFilters={{ q: '', station: '', type: '', status: '', active: 'active', limit: result.limit }}
        sources={sources}
        stations={stations}
      />
    );
  }

  if (tab === 'sources') {
    const sources = await listSources();
    content = <AdminSourcesPanel initialSources={sources} />;
  }

  if (tab === 'coverage') {
    const result = await listCoverage({ page: 1 });
    content = (
      <AdminCoveragePanel
        initialStations={result.stations}
        initialTotal={result.total}
        initialQuery=""
      />
    );
  }

  if (tab === 'moderation') {
    const result = await listModeration({ status: 'all', page: 1 });
    content = (
      <section className="rc-admin-section">
        <div className="rc-admin-section-head">
          <div>
            <span className="sr-label">Moderation history</span>
            <h2>All reports</h2>
          </div>
          <Link className="sr-textbtn" href="/operations/railcare?status=all">
            Open review queue
          </Link>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table rc-admin-table">
            <thead>
              <tr>
                <th>Report</th>
                <th>Station</th>
                <th>Issue</th>
                <th>Status</th>
                <th>Reviewed</th>
              </tr>
            </thead>
            <tbody>
              {result.reports.map((report) => (
                <tr key={report.id}>
                  <td data-label="Report">
                    <strong className="admin-mono">{report.reference}</strong>
                    <span>{formatDateTime(report.createdAt)}</span>
                  </td>
                  <td data-label="Station">
                    {report.stationCode}
                    <span>{report.stationName}</span>
                  </td>
                  <td data-label="Issue">
                    {REPORT_TYPE_LABELS[report.reportType] || report.reportType}
                    {report.facilityName ? <span>{report.facilityName}</span> : null}
                    {report.reviewNote ? <span>Note: {report.reviewNote}</span> : null}
                  </td>
                  <td data-label="Status">
                    {REPORT_STATUS_LABELS[report.status] || report.status}
                  </td>
                  <td data-label="Reviewed">
                    {formatDateTime(report.reviewedAt) || 'Not reviewed'}
                    {report.reviewerEmail !== 'unknown' ? (
                      <span>{report.reviewerEmail}</span>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!result.reports.length ? (
          <p className="account-empty">No reports have been submitted.</p>
        ) : null}
      </section>
    );
  }

  if (tab === 'audit') {
    const events = await listRailCareAudit({ limit: 100 });
    content = (
      <section className="rc-admin-section">
        <div className="rc-admin-section-head">
          <div>
            <span className="sr-label">Administration · audit scope</span>
            <h2>RailCare events</h2>
          </div>
          <Link className="sr-textbtn" href="/admin/audit">
            Full audit log
          </Link>
        </div>
        <p className="rc-admin-note">
          Metadata records field names and status transitions only — never report details
          or preference values.
        </p>
        <div className="admin-table-wrap">
          <table className="admin-table admin-audit-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Actor</th>
                <th>Action</th>
                <th>Target</th>
                <th>Metadata</th>
              </tr>
            </thead>
            <tbody>
              {events.map((event) => (
                <tr key={event.id}>
                  <td data-label="Time" className="admin-mono">
                    {formatDateTime(event.createdAt) || event.createdAt}
                  </td>
                  <td data-label="Actor">{event.actorEmail}</td>
                  <td data-label="Action" className="admin-mono">{event.action}</td>
                  <td data-label="Target">
                    {event.targetType || '—'} {event.targetId ? `· ${event.targetId}` : ''}
                  </td>
                  <td data-label="Metadata" className="admin-mono rc-audit-meta">
                    {event.metadata ? JSON.stringify(event.metadata) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!events.length ? <p className="account-empty">No RailCare events yet.</p> : null}
      </section>
    );
  }

  return (
    <PageShell user={user}>
      <div className="site-page sr-shell">
        <nav className="rc-breadcrumb" aria-label="Breadcrumb">
          <Link href="/admin/users">
            <ArrowLeft size={13} aria-hidden="true" /> Administration
          </Link>
          <span>/</span>
          <span>RailCare</span>
        </nav>

        <header className="site-page-head">
          <span className="sr-label">Administration · passenger support</span>
          <h1>RailCare management</h1>
          <p>
            Facility records, sources, station coverage, moderation history, and the
            RailCare audit trail. Every change is attributed.
          </p>
          <div className="rc-page-meta">
            <Link className="sr-textbtn" href="/railcare/directory">
              <ShieldCheck size={13} aria-hidden="true" /> Public directory
            </Link>
            <Link className="sr-textbtn" href="/railcare">
              Journey support
            </Link>
          </div>
        </header>

        <nav className="rc-tabs rc-admin-tabs" aria-label="RailCare admin sections">
          {TABS.filter((entry) => entry.id !== 'audit' || canAudit).map((entry) => (
            <TabLink tab={entry} active={tab === entry.id} key={entry.id} />
          ))}
        </nav>

        {content}
      </div>
    </PageShell>
  );
}
