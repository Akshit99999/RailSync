import Link from 'next/link';
import { Flag } from 'lucide-react';
import { gapCopy } from '@/lib/railcare/coverage';
import { NEEDS } from '@/lib/railcare/constants';

export default function CoverageGaps({ coverage, stationName, stationCode, compact = false }) {
  if (!coverage) return null;

  if (!coverage.gaps.length) {
    if (compact) return null;
    return (
      <div className="rc-coverage-note rc-coverage-note-ok">
        <span className="sr-label">Listed coverage</span>
        <p>
          All {coverage.total} minimum support needs have at least one listing. Check each
          row&apos;s availability and verification state before relying on it.
        </p>
      </div>
    );
  }

  if (compact) {
    return (
      <div className="rc-gaps-compact" aria-label="Unlisted support needs">
        <span className="sr-label">Unlisted</span>
        <div className="rc-gaps-pills">
          {coverage.gaps.map((need) => (
            <span key={need} className="rc-gap-pill">
              {NEEDS[need]?.label || need}
            </span>
          ))}
        </div>
        {stationCode ? (
          <Link className="rc-report-link" href={`/railcare/reports/new?station=${stationCode}`}>
            <Flag size={11} aria-hidden="true" /> Report missing
          </Link>
        ) : null}
      </div>
    );
  }

  return (
    <section className="rc-gaps" aria-label="Coverage gaps">
      <div className="rc-gaps-head">
        <span className="sr-label">Coverage gaps</span>
        <span>
          {coverage.gaps.length} of {coverage.total} needs not listed
        </span>
      </div>
      <ul>
        {coverage.gaps.map((need) => (
          <li key={need}>{gapCopy(stationName, need)}</li>
        ))}
      </ul>
      <p className="rc-gap-note">
        A missing listing means RailCare has no record. It does not confirm that the
        facility is absent.
      </p>
      {stationCode ? (
        <Link className="rc-report-link" href={`/railcare/reports/new?station=${stationCode}`}>
          <Flag size={12} aria-hidden="true" /> Report a missing facility
        </Link>
      ) : null}
    </section>
  );
}
