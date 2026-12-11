'use client';

import { useState } from 'react';
import { Check, Search } from 'lucide-react';
import { COVERAGE_STATUSES } from '@/lib/railcare/constants';

const COVERAGE_LABELS = {
  covered: 'Covered',
  partial: 'Partial',
  not_covered: 'Not covered',
};

export default function AdminCoveragePanel({ initialStations, initialTotal, initialQuery }) {
  const [stations, setStations] = useState(initialStations || []);
  const [total, setTotal] = useState(initialTotal || 0);
  const [query, setQuery] = useState(initialQuery || '');
  const [drafts, setDrafts] = useState({});
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [page, setPage] = useState(1);

  const load = async (nextQuery = query, nextPage = 1) => {
    setError('');
    try {
      const response = await fetch(
        `/api/admin/railcare/coverage?q=${encodeURIComponent(nextQuery)}&page=${nextPage}`,
        { cache: 'no-store' }
      );
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'Coverage could not be loaded.');
        return;
      }
      setStations(data.stations || []);
      setTotal(data.total || 0);
      setPage(nextPage);
    } catch {
      setError('Network error while loading coverage.');
    }
  };

  const draftFor = (station) =>
    drafts[station.stationCode] || {
      status: station.coverageStatus || 'partial',
      note: station.note || '',
    };

  const updateDraft = (code, patch) => {
    setDrafts((current) => ({ ...current, [code]: { ...draftFor({ stationCode: code, coverageStatus: 'partial', note: '' }), ...current[code], ...patch } }));
  };

  const save = async (station) => {
    const draft = draftFor(station);
    setError('');
    setBusy(station.stationCode);
    try {
      const response = await fetch(
        `/api/admin/railcare/coverage/${encodeURIComponent(station.stationCode)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: draft.status, note: draft.note }),
        }
      );
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'Coverage could not be saved.');
        return;
      }
      setStations((current) =>
        current.map((row) =>
          row.stationCode === station.stationCode ? { ...row, ...data.coverage } : row
        )
      );
      setNotice(`Coverage saved for ${station.stationCode}.`);
    } catch {
      setError('Network error while saving coverage.');
    } finally {
      setBusy('');
    }
  };

  const pages = Math.max(1, Math.ceil(total / 25));

  return (
    <div className="rc-admin-panel">
      <div className="rc-admin-toolbar">
        <p className="rc-admin-note">
          Coverage records the operator&apos;s assessment for a station. Listed coverage is
          still calculated from active facility rows on public pages.
        </p>
      </div>

      <form
        className="rc-admin-search"
        onSubmit={(event) => {
          event.preventDefault();
          load(query, 1);
        }}
      >
        <Search size={15} aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Station code or name"
          aria-label="Search stations"
          maxLength={100}
        />
        <button className="rail-btn-secondary" type="submit">
          Search
        </button>
      </form>

      {error ? <p className="auth-error" role="alert">{error}</p> : null}
      {notice ? <p className="rc-admin-notice">{notice}</p> : null}

      <div className="admin-table-wrap">
        <table className="admin-table rc-admin-table">
          <thead>
            <tr>
              <th>Station</th>
              <th>Listed facilities</th>
              <th>Assessed coverage</th>
              <th>Note</th>
              <th>Save</th>
            </tr>
          </thead>
          <tbody>
            {stations.map((station) => {
              const draft = draftFor(station);
              return (
                <tr key={station.stationCode}>
                  <td data-label="Station">
                    <strong>{station.stationCode}</strong>
                    <span>{station.stationName}</span>
                    {!station.coverageStatus ? (
                      <span className="rc-admin-tag">NOT ASSESSED</span>
                    ) : null}
                  </td>
                  <td data-label="Listed facilities">{station.facilityCount} active</td>
                  <td data-label="Assessed coverage">
                    <select
                      className="admin-role-select"
                      value={draft.status}
                      onChange={(event) =>
                        updateDraft(station.stationCode, { status: event.target.value })
                      }
                      aria-label={`Coverage for ${station.stationCode}`}
                    >
                      {COVERAGE_STATUSES.map((status) => (
                        <option value={status} key={status}>
                          {COVERAGE_LABELS[status]}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td data-label="Note">
                    <input
                      className="rc-admin-inline-input"
                      value={draft.note}
                      onChange={(event) =>
                        updateDraft(station.stationCode, { note: event.target.value })
                      }
                      maxLength={255}
                      placeholder="Coverage note"
                      aria-label={`Coverage note for ${station.stationCode}`}
                    />
                  </td>
                  <td data-label="Save">
                    <button
                      type="button"
                      className="sr-textbtn"
                      onClick={() => save(station)}
                      disabled={busy === station.stationCode}
                    >
                      <Check size={13} aria-hidden="true" />
                      {busy === station.stationCode ? 'Saving…' : 'Save'}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="rc-admin-pagination">
        <span>
          {total} stations · page {page} of {pages}
        </span>
        <div>
          <button
            type="button"
            className="sr-textbtn"
            disabled={page <= 1}
            onClick={() => load(query, page - 1)}
          >
            Previous
          </button>
          <button
            type="button"
            className="sr-textbtn"
            disabled={page >= pages}
            onClick={() => load(query, page + 1)}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
