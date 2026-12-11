import Link from 'next/link';
import { redirect } from 'next/navigation';
import { FileWarning } from 'lucide-react';
import PageShell from '@/components/PageShell';
import ReportReviewActions from '@/components/railcare/ReportReviewActions';
import { PERMISSIONS, requirePermission } from '@/lib/auth/authorize';
import { getCurrentUser } from '@/lib/auth/session';
import {
  REPORT_STATUS_LABELS,
  REPORT_TYPE_LABELS,
  FACILITY_STATUS_LABELS,
} from '@/lib/railcare/constants';
import { formatDateTime } from '@/lib/railcare/format';
import { reportStatusTone } from '@/lib/railcare/presentation';
import { getReport, listReviewQueue } from '@/lib/railcare/reports';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'RailCare report queue',
  description: 'Operator review queue for passenger-submitted RailCare facility reports.',
};

const STATUS_FILTERS = ['unverified', 'reviewing', 'resolved', 'rejected', 'all'];
const TYPE_FILTERS = ['', 'missing', 'unavailable', 'incorrect', 'other'];

export default async function RailCareQueuePage({ searchParams }) {
  const params = await searchParams;
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/operations/railcare');
  await requirePermission(user, PERMISSIONS.RAILCARE_REPORTS_REVIEW, '/operations/railcare');

  const queue = await listReviewQueue({
    status: params.status || 'unverified',
    station: params.station || '',
    type: params.type || '',
    page: params.page || 1,
  });

  const selectedId = String(params.report || queue.reports[0]?.id || '');
  const selected = selectedId ? await getReport(selectedId) : null;

  return (
    <PageShell user={user}>
      <div className="site-page rc-page">
        <nav className="rc-breadcrumb" aria-label="Breadcrumb">
          <Link href="/operations">Operations</Link>
          <span>/</span>
          <span>RailCare reports</span>
        </nav>

        <header className="site-page-head rc-page-head">
          <span className="sr-label">Operations · RailCare moderation</span>
          <h1>Report queue</h1>
          <p>
            Passenger reports about missing, unavailable, or incorrect facility records.
            A report is unverified until you review it, and only a resolved report with a
            facility update changes a public record.
          </p>
          <div className="rc-page-meta">
            <span>{queue.total} reports in this view</span>
            <Link className="sr-textbtn" href="/railcare/directory">
              Open public directory
            </Link>
          </div>
        </header>

        <form className="rc-filters rc-queue-filters" action="/operations/railcare" method="get">
          <label className="rc-field">
            <span className="sr-label">Status</span>
            <select name="status" defaultValue={queue.filters.status}>
              {STATUS_FILTERS.map((status) => (
                <option value={status} key={status}>
                  {status === 'all' ? 'All statuses' : REPORT_STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          </label>
          <label className="rc-field">
            <span className="sr-label">Station code</span>
            <input
              name="station"
              defaultValue={queue.filters.station}
              placeholder="Any station"
              maxLength={10}
            />
          </label>
          <label className="rc-field">
            <span className="sr-label">Issue type</span>
            <select name="type" defaultValue={queue.filters.type}>
              {TYPE_FILTERS.map((type) => (
                <option value={type} key={type || 'any'}>
                  {type ? REPORT_TYPE_LABELS[type] : 'Any issue'}
                </option>
              ))}
            </select>
          </label>
          <div className="rc-filter-actions">
            <button className="rail-btn-primary" type="submit">
              Filter queue
            </button>
          </div>
        </form>

        <div className="rc-queue-layout">
          <section className="rc-queue-list" aria-label="Reports awaiting review">
            {queue.reports.length ? (
              queue.reports.map((report) => {
                const tone = reportStatusTone(report.status);
                const isActive = report.id === selectedId;
                return (
                  <Link
                    key={report.id}
                    className={`rc-queue-row${isActive ? ' is-active' : ''}`}
                    href={`/operations/railcare?${new URLSearchParams({
                      status: queue.filters.status,
                      ...(queue.filters.station ? { station: queue.filters.station } : {}),
                      ...(queue.filters.type ? { type: queue.filters.type } : {}),
                      report: report.id,
                    }).toString()}`}
                    aria-current={isActive ? 'true' : undefined}
                  >
                    <div className="rc-queue-row-head">
                      <strong className="rc-code">{report.reference}</strong>
                      <span className={`rc-status rc-status-${tone}`}>
                        <span className={`rc-dot rc-dot-${tone}`} aria-hidden="true" />
                        {REPORT_STATUS_LABELS[report.status] || report.status}
                      </span>
                    </div>
                    <p>
                      {report.stationCode} · {report.stationName}
                    </p>
                    <p className="rc-table-sub">
                      {REPORT_TYPE_LABELS[report.reportType] || report.reportType}
                      {report.facilityName ? ` · ${report.facilityName}` : ''}
                    </p>
                    <p className="rc-table-sub">{formatDateTime(report.createdAt)}</p>
                  </Link>
                );
              })
            ) : (
              <div className="rc-empty">
                <strong>No reports match this view.</strong>
                <span>
                  Adjust the filters, or open the public directory to see the current
                  facility records.
                </span>
              </div>
            )}
          </section>

          <aside className="rc-queue-detail" aria-label="Selected report">
            {selected ? (
              <>
                <div className="rc-queue-detail-head">
                  <span className="sr-label">Report detail</span>
                  <h2>
                    <span className="rc-code">{selected.reference}</span>{' '}
                    {selected.stationCode} · {selected.stationName}
                  </h2>
                  <span className={`rc-status rc-status-${reportStatusTone(selected.status)}`}>
                    <span
                      className={`rc-dot rc-dot-${reportStatusTone(selected.status)}`}
                      aria-hidden="true"
                    />
                    {REPORT_STATUS_LABELS[selected.status] || selected.status}
                  </span>
                </div>

                <dl className="rc-queue-facts">
                  <div>
                    <dt>Issue</dt>
                    <dd>{REPORT_TYPE_LABELS[selected.reportType] || selected.reportType}</dd>
                  </div>
                  <div>
                    <dt>Facility</dt>
                    <dd>{selected.facilityName || 'Not linked to a facility'}</dd>
                  </div>
                  <div>
                    <dt>Submitted</dt>
                    <dd>{formatDateTime(selected.createdAt)}</dd>
                  </div>
                  <div>
                    <dt>Reviewed</dt>
                    <dd>{formatDateTime(selected.reviewedAt) || 'Not reviewed'}</dd>
                  </div>
                </dl>

                <div className="rc-queue-detail-block">
                  <span className="sr-label">Passenger description</span>
                  <p>{selected.details}</p>
                </div>

                {selected.sharePreferences && selected.sharedPreferences ? (
                  <div className="rc-queue-detail-block rc-queue-shared">
                    <span className="sr-label">Shared accessibility preferences</span>
                    <p>
                      {[
                        selected.sharedPreferences.stepFree ? 'Step-free route' : null,
                        selected.sharedPreferences.liftRequired ? 'Lift required' : null,
                        selected.sharedPreferences.wheelchairAssistance
                          ? 'Wheelchair assistance'
                          : null,
                        selected.sharedPreferences.hearingSupport ? 'Hearing support' : null,
                        selected.sharedPreferences.visualSupport ? 'Visual support' : null,
                        selected.sharedPreferences.extraBoardingMinutes
                          ? `${selected.sharedPreferences.extraBoardingMinutes} min extra boarding`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(' · ') || 'No preferences shared.'}
                    </p>
                    <p className="rc-field-note">
                      Shared by the passenger for this report only. Not shown publicly.
                    </p>
                  </div>
                ) : null}

                {selected.facility ? (
                  <div className="rc-queue-detail-block">
                    <span className="sr-label">Current facility record</span>
                    <p>
                      {selected.facility.name} ·{' '}
                      {FACILITY_STATUS_LABELS[selected.facility.status] ||
                        selected.facility.status}{' '}
                      · {selected.facility.verificationStatus}
                    </p>
                    <p className="rc-field-note">
                      {selected.facility.openingHours || 'Hours not listed'}
                      {selected.facility.availabilityNote
                        ? ` · ${selected.facility.availabilityNote}`
                        : ''}
                    </p>
                  </div>
                ) : null}

                {selected.reviewNote ? (
                  <div className="rc-queue-detail-block">
                    <span className="sr-label">Review note</span>
                    <p>{selected.reviewNote}</p>
                  </div>
                ) : null}

                <ReportReviewActions report={selected} />
              </>
            ) : (
              <div className="rc-empty">
                <FileWarning size={18} aria-hidden="true" />
                <strong>Select a report from the queue.</strong>
                <span>Its detail and review actions appear here.</span>
              </div>
            )}
          </aside>
        </div>
      </div>
    </PageShell>
  );
}
