import { coverageLabel, coverageTone } from '@/lib/railcare/coverage';
import { groupFacilitiesByZone } from '@/lib/railcare/presentation';
import CoverageGaps from './CoverageGaps';
import FacilityRow from './FacilityRow';
import FacilitySchematic from './FacilitySchematic';

export default function StationSupportPanel({
  station,
  facilities,
  coverage,
  coverageRecord,
  showSchematic = true,
  showHeading = true,
  preferences = null,
  compact = false,
}) {
  const groups = groupFacilitiesByZone(facilities);

  return (
    <section className="rc-panel rc-station-panel" aria-labelledby="rc-station-title">
      {showHeading ? (
        <div className="rc-panel-head">
          <div>
            <span className="sr-label">
              Station support · {station.zoneCode || 'Indian Railways'}
            </span>
            <h2 id="rc-station-title">
              {station.name} <span className="rc-code">{station.code}</span>
            </h2>
          </div>
          <span className={`rc-coverage rc-coverage-${coverageTone(coverage)}`}>
            {coverageLabel(coverage)}
          </span>
        </div>
      ) : null}

      {!compact ? (
        <p className="rc-panel-sub">
          Facilities are listed with their source and verification state. Confirm current
          availability and location with station staff before relying on a listing.
        </p>
      ) : null}

      <CoverageGaps
        coverage={coverage}
        stationName={station.name}
        stationCode={station.code}
        compact={compact}
      />

      {showSchematic ? (
        <FacilitySchematic
          facilities={facilities}
          stationName={station.name}
          hideEmpty={compact}
        />
      ) : null}

      {groups.length ? (
        groups.map((group) => (
          <section className="rc-zone" key={group.zone} aria-label={`${group.zone} facilities`}>
            <div className="rc-zone-head">
              <span className="sr-label">{group.zone}</span>
              <span>{group.facilities.length} listed</span>
            </div>
            {group.facilities.map((facility) => (
              <FacilityRow
                facility={facility}
                preferences={preferences}
                compact={compact}
                key={facility.id}
              />
            ))}
          </section>
        ))
      ) : (
        <div className="rc-empty">
          <strong>No RailCare listings for {station.name} yet.</strong>
          <span>This reflects RailCare records, not absence on site.</span>
        </div>
      )}

      {!compact ? (
        <div className="rc-panel-foot">
          <span className="sr-label">Coverage note</span>
          <p>
            {coverageRecord?.note ||
              'No coverage note is recorded for this station. Listed coverage is calculated only from active RailCare records.'}
          </p>
          <p className="rc-foot-note">
            Coverage reflects RailCare listings, not an official station audit. Source and
            verification state are shown on every facility row.
          </p>
        </div>
      ) : null}
    </section>
  );
}
