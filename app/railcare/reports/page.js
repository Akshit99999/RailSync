import Link from 'next/link';
import { redirect } from 'next/navigation';
import { FilePlus2 } from 'lucide-react';
import PageShell from '@/components/PageShell';
import { getCurrentUser } from '@/lib/auth/session';
import { formatDateTime } from '@/lib/railcare/format';
import { REPORT_STATUS_LABELS, REPORT_TYPE_LABELS } from '@/lib/railcare/constants';
import { reportStatusTone } from '@/lib/railcare/presentation';
import { listMyReports } from '@/lib/railcare/reports';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'My RailCare reports',
  description: 'Track the review status of facility reports you submitted.',
};

export default async function MyRailCareReportsPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/railcare/reports');

  const reports = await listMyReports(user.userId);

  return (
    <PageShell user={user}>
      <div className="site-page rc-page">
        <nav className="rc-breadcrumb" aria-label="Breadcrumb">
          <Link href="/railcare">RailCare</Link>
          <span>/</span>
          <span>My reports</span>
        </nav>

        <header className="site-page-head rc-page-head">
          <span className="sr-label">RailCare · private account record</span>
          <h1>My reports</h1>
          <p>
            Reports you submitted. A report is unverified until an operator reviews it; a
            report by itself does not change a facility record.
          </p>
          <div className="rc-page-meta">
            <span>{reports.length} reports</span>
            <Link className="sr-textbtn" href="/railcare/reports/new">
              <FilePlus2 size={14} aria-hidden="true" /> Report an issue
            </Link>
          </div>
        </header>

        {reports.length ? (
          <section className="rc-report-list" aria-label="Your reports">
            {reports.map((report) => (
              <article className="rc-report-row" key={report.id}>
                <div>
                  <span className="sr-label">Reference</span>
                  <strong className="rc-code">{report.reference}</strong>
                </div>
                <div>
                  <span className="sr-label">Station</span>
                  <Link href={`/railcare/stations/${report.stationCode}`}>
                    {report.stationCode} · {report.stationName}
                  </Link>
                </div>
                <div>
                  <span className="sr-label">Issue</span>
                  <span>{REPORT_TYPE_LABELS[report.reportType] || report.reportType}</span>
                  {report.facilityName ? (
                    <span className="rc-table-sub">{report.facilityName}</span>
                  ) : null}
                </div>
                <div>
                  <span
                    className={`rc-status rc-status-${reportStatusTone(report.status)}`}
                  >
                    <span
                      className={`rc-dot rc-dot-${reportStatusTone(report.status)}`}
                      aria-hidden="true"
                    />
                    {REPORT_STATUS_LABELS[report.status] || report.status}
                  </span>
                  <span className="rc-table-sub">{formatDateTime(report.createdAt)}</span>
                </div>
                {report.reviewNote ? (
                  <p className="rc-report-note">
                    <span className="sr-label">Operator note</span>
                    {report.reviewNote}
                  </p>
                ) : null}
              </article>
            ))}
          </section>
        ) : (
          <div className="rc-empty">
            <strong>No reports submitted from this account yet.</strong>
            <span>
              Report a missing or unavailable facility from a station page, or start a new
              report.
            </span>
            <Link className="rail-btn-primary" href="/railcare/reports/new">
              Report a facility issue
            </Link>
          </div>
        )}
      </div>
    </PageShell>
  );
}
