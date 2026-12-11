import Link from 'next/link';
import { facilityLocation, facilityState, facilityTypeLabel } from '@/lib/railcare/presentation';
import DirectoryPagination from './DirectoryPagination';

export default function FacilityDirectoryTable({ facilities, filters, total, page, limit }) {
  if (!facilities.length) {
    return (
      <div className="rc-empty rc-directory-empty">
        <strong>No facilities match these filters.</strong>
        <span>
          Try another station, facility type, platform, accessibility need, or
          availability.
        </span>
        <Link className="sr-textbtn" href="/railcare/directory">
          Clear filters
        </Link>
      </div>
    );
  }

  return (
    <div className="rc-results">
      <div className="rc-results-head">
        <span className="sr-label">Facility directory</span>
        <span>{total} matching records</span>
      </div>

      <div className="rc-table-wrap">
        <table className="rc-table">
          <caption className="sr-only">
            RailCare facilities filtered by station, type, platform, accessibility need,
            and availability.
          </caption>
          <thead>
            <tr>
              <th>Station</th>
              <th>Facility</th>
              <th>Location</th>
              <th>Availability</th>
              <th>Source</th>
              <th>
                <span className="sr-only">Open station</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {facilities.map((facility) => {
              const state = facilityState(facility);
              return (
                <tr key={facility.id}>
                  <td data-label="Station">
                    <Link
                      className="rc-station-link"
                      href={`/railcare/stations/${facility.stationCode}`}
                    >
                      <strong className="rc-code">{facility.stationCode}</strong>
                      <span>{facility.stationName}</span>
                    </Link>
                  </td>
                  <td data-label="Facility">
                    <strong>{facility.name}</strong>
                    <span className="rc-table-sub">{facilityTypeLabel(facility.type)}</span>
                  </td>
                  <td data-label="Location">
                    {facilityLocation(facility)}
                    {facility.zone ? <span className="rc-table-sub">{facility.zone}</span> : null}
                  </td>
                  <td data-label="Availability">
                    <span className={`rc-status rc-status-${state.tone}`}>
                      <span className={`rc-dot rc-dot-${state.tone}`} aria-hidden="true" />
                      {state.label}
                    </span>
                    <span className="rc-table-sub">
                      {facility.openingHours || 'Hours not listed'}
                    </span>
                  </td>
                  <td data-label="Source">
                    {facility.source.name}
                    <span className="rc-table-sub">
                      {facility.source.isSample ? 'Sample source · ' : ''}
                      {facility.verification.isVerified ? 'Operator verified' : 'Not verified'}
                    </span>
                  </td>
                  <td data-label="Open">
                    <Link
                      className="sr-textbtn"
                      href={`/railcare/stations/${facility.stationCode}`}
                    >
                      Open
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <DirectoryPagination
        basePath="/railcare/directory"
        query={{ view: 'facilities', ...filters, page: undefined }}
        page={page}
        limit={limit}
        total={total}
      />
    </div>
  );
}
