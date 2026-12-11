import Link from 'next/link';
import { coverageLabel, coverageTone } from '@/lib/railcare/coverage';
import { formatDate } from '@/lib/railcare/format';
import DirectoryPagination from './DirectoryPagination';

export default function StationDirectoryTable({ stations, q, total, page, limit }) {
  if (!stations.length) {
    return (
      <div className="rc-empty rc-directory-empty">
        <strong>No stations match this search.</strong>
        <span>Try a station code or name, or clear the search.</span>
        <Link className="sr-textbtn" href="/railcare/directory?view=stations">
          Clear search
        </Link>
      </div>
    );
  }

  return (
    <div className="rc-results">
      <div className="rc-results-head">
        <span className="sr-label">Station directory</span>
        <span>{total} stations with a RailCare record</span>
      </div>

      <div className="rc-table-wrap">
        <table className="rc-table">
          <caption className="sr-only">
            Stations with RailCare coverage and facility counts.
          </caption>
          <thead>
            <tr>
              <th>Station</th>
              <th>Zone</th>
              <th>Facilities listed</th>
              <th>Listed coverage</th>
              <th>Last update</th>
              <th>
                <span className="sr-only">Open station</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {stations.map((station) => (
              <tr key={station.code}>
                <td data-label="Station">
                  <Link className="rc-station-link" href={`/railcare/stations/${station.code}`}>
                    <strong className="rc-code">{station.code}</strong>
                    <span>{station.name}</span>
                  </Link>
                </td>
                <td data-label="Zone">{station.zoneCode || '—'}</td>
                <td data-label="Facilities listed">{station.facilityCount}</td>
                <td data-label="Listed coverage">
                  <span className={`rc-status rc-status-${coverageTone(station.coverage)}`}>
                    <span
                      className={`rc-dot rc-dot-${coverageTone(station.coverage)}`}
                      aria-hidden="true"
                    />
                    {coverageLabel(station.coverage)}
                  </span>
                  {station.coverageNote ? (
                    <span className="rc-table-sub">{station.coverageNote}</span>
                  ) : null}
                </td>
                <td data-label="Last update">
                  {station.coverageUpdatedAt ? formatDate(station.coverageUpdatedAt) : 'Not recorded'}
                </td>
                <td data-label="Open">
                  <Link className="sr-textbtn" href={`/railcare/stations/${station.code}`}>
                    Open
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <DirectoryPagination
        basePath="/railcare/directory"
        query={{ view: 'stations', q, page: undefined }}
        page={page}
        limit={limit}
        total={total}
      />
    </div>
  );
}
