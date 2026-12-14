import Link from 'next/link';
import { Clock3, Flag, MapPin } from 'lucide-react';
import {
  accessTagLabel,
  facilityLocation,
  facilityState,
  facilityTypeLabel,
} from '@/lib/railcare/presentation';
import { matchPreferences } from '@/lib/railcare/access';
import SourceStamp from './SourceStamp';

export default function FacilityRow({ facility, preferences = null, compact = false }) {
  const state = facilityState(facility);
  const match = preferences ? matchPreferences(facility, preferences) : { matched: false, reasons: [] };

  if (compact) {
    return (
      <article className="rc-facility rc-facility-compact" id={`facility-${facility.id}`}>
        <div className="rc-facility-main">
          <div className="rc-facility-title">
            <h3>{facility.name}</h3>
            {match.matched ? (
              <span className="rc-for-you" title={match.reasons.join(' · ')}>
                For you
              </span>
            ) : null}
            <span className={`rc-status rc-status-${state.tone}`}>
              <span className={`rc-dot rc-dot-${state.tone}`} aria-hidden="true" />
              {state.label}
            </span>
          </div>

          <p className="rc-facility-meta">
            <span className="rc-code">{facilityTypeLabel(facility.type)}</span>
            <span>
              <MapPin size={12} aria-hidden="true" /> {facilityLocation(facility)}
            </span>
            <span>
              <Clock3 size={12} aria-hidden="true" /> {facility.openingHours || 'Hours not listed'}
            </span>
          </p>

          {facility.directions ? (
            <p className="rc-directions rc-directions-compact">{facility.directions}</p>
          ) : null}
        </div>

        <div className="rc-facility-actions">
          <Link
            className="rc-report-link"
            href={`/railcare/reports/new?station=${facility.stationCode}&facility=${encodeURIComponent(facility.id)}`}
            title="Report an issue with this facility"
          >
            <Flag size={11} aria-hidden="true" /> Report
          </Link>
        </div>
      </article>
    );
  }

  return (
    <article className="rc-facility" id={`facility-${facility.id}`}>
      <div className="rc-facility-main">
        <div className="rc-facility-title">
          <h3>{facility.name}</h3>
          {match.matched ? (
            <span className="rc-for-you" title={match.reasons.join(' · ')}>
              For you · {match.reasons.join(' · ')}
            </span>
          ) : null}
          <span className={`rc-status rc-status-${state.tone}`}>
            <span className={`rc-dot rc-dot-${state.tone}`} aria-hidden="true" />
            {state.label}
          </span>
        </div>

        <p className="rc-facility-meta">
          <span className="rc-code">{facilityTypeLabel(facility.type)}</span>
          <span>
            <MapPin size={12} aria-hidden="true" /> {facilityLocation(facility)}
          </span>
          {facility.zone ? <span>{facility.zone}</span> : null}
        </p>

        {facility.description ? (
          <p className="rc-facility-description">{facility.description}</p>
        ) : null}

        <p className="rc-directions">
          {facility.directions || 'Directions are not listed. Ask station staff for the current location.'}
        </p>

        <div className="rc-facility-bottom">
          <span className="rc-hours">
            <Clock3 size={13} aria-hidden="true" />
            {facility.openingHours || 'Hours not listed'}
          </span>
          {facility.availabilityNote ? (
            <span className="rc-availability-note">{facility.availabilityNote}</span>
          ) : null}
        </div>

        {facility.tags.length ? (
          <div className="rc-tags" aria-label="Accessibility and service tags">
            {facility.tags.map((tag) => (
              <span key={tag}>{accessTagLabel(tag)}</span>
            ))}
          </div>
        ) : null}

        <SourceStamp facility={facility} />

        <Link
          className="rc-report-link"
          href={`/railcare/reports/new?station=${facility.stationCode}&facility=${encodeURIComponent(facility.id)}`}
        >
          <Flag size={12} aria-hidden="true" /> Report an issue with this facility
        </Link>
      </div>

      <div className="rc-facility-side">
        <span className="sr-label">Where</span>
        <strong>{facilityLocation(facility)}</strong>
        <span>{facility.zone || 'Zone not listed'}</span>
        <span className="rc-map-note">
          {facility.map ? 'Shown on the schematic' : 'Text directions only'}
        </span>
      </div>
    </article>
  );
}
