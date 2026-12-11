import Link from 'next/link';
import {
  FACILITY_STATUSES,
  FACILITY_STATUS_LABELS,
  FACILITY_TYPES,
  FACILITY_TYPE_LABELS,
  NEEDS,
} from '@/lib/railcare/constants';

export default function FacilityDirectoryFilters({ filters }) {
  return (
    <form className="rc-filters" action="/railcare/directory" method="get">
      <input type="hidden" name="view" value="facilities" />

      <label className="rc-field rc-field-wide">
        <span className="sr-label">Search</span>
        <input
          name="q"
          defaultValue={filters.q}
          placeholder="Facility, station, or directions"
          maxLength={100}
        />
      </label>

      <label className="rc-field">
        <span className="sr-label">Station code</span>
        <input
          name="station"
          defaultValue={filters.station}
          placeholder="e.g. NDLS"
          maxLength={10}
        />
      </label>

      <label className="rc-field">
        <span className="sr-label">Facility type</span>
        <select name="type" defaultValue={filters.type}>
          <option value="">All types</option>
          {FACILITY_TYPES.map((type) => (
            <option key={type} value={type}>
              {FACILITY_TYPE_LABELS[type]}
            </option>
          ))}
        </select>
      </label>

      <label className="rc-field">
        <span className="sr-label">Platform</span>
        <input
          name="platform"
          defaultValue={filters.platform}
          placeholder="e.g. 1"
          maxLength={5}
        />
      </label>

      <label className="rc-field">
        <span className="sr-label">Accessibility need</span>
        <select name="need" defaultValue={filters.need}>
          <option value="">Any need</option>
          {Object.entries(NEEDS).map(([need, rule]) => (
            <option key={need} value={need}>
              {rule.label}
            </option>
          ))}
        </select>
      </label>

      <label className="rc-field">
        <span className="sr-label">Availability</span>
        <select name="status" defaultValue={filters.status}>
          <option value="">Any availability</option>
          {FACILITY_STATUSES.map((status) => (
            <option key={status} value={status}>
              {FACILITY_STATUS_LABELS[status]}
            </option>
          ))}
        </select>
      </label>

      <div className="rc-filter-actions">
        <button className="rail-btn-primary" type="submit">
          Apply filters
        </button>
        <Link className="sr-textbtn" href="/railcare/directory?view=facilities">
          Reset
        </Link>
      </div>
    </form>
  );
}
