'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react';
import {
  FACILITY_TYPES,
  FACILITY_TYPE_LABELS,
  REPORT_TYPES,
  REPORT_TYPE_LABELS,
} from '@/lib/railcare/constants';

export default function ReportForm({
  stations,
  facilities,
  initialStation = '',
  initialFacility = null,
}) {
  const [station, setStation] = useState(initialStation || stations[0]?.code || '');
  const [reportType, setReportType] = useState(
    initialFacility ? 'unavailable' : 'missing'
  );
  const [facilityId, setFacilityId] = useState(initialFacility?.id || '');
  const [facilityType, setFacilityType] = useState(
    initialFacility?.type || 'accessible_toilet'
  );
  const [details, setDetails] = useState('');
  const [sharePreferences, setSharePreferences] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState(null);

  const stationFacilities = useMemo(
    () => facilities.filter((facility) => facility.stationCode === station),
    [facilities, station]
  );
  const selectedFacility = stationFacilities.find((facility) => facility.id === facilityId);

  const changeStation = (value) => {
    setStation(value);
    setFacilityId('');
    setError('');
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');

    if (details.trim().length < 10) {
      setError('Please add at least 10 characters describing what you saw.');
      return;
    }
    if (reportType !== 'missing' && !facilityId) {
      setError('Choose the facility this report is about.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/railcare/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stationCode: station,
          reportType,
          details: details.trim(),
          facilityId: reportType === 'missing' ? null : facilityId,
          facilityType: reportType === 'missing' ? facilityType : null,
          sharePreferences,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'The report could not be submitted.');
        return;
      }
      setReceipt(data.report);
    } catch {
      setError('Network error. Check the connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (receipt) {
    return (
      <section className="rc-receipt" aria-live="polite">
        <span className="sr-label">Report received</span>
        <div className="rc-receipt-head">
          <CheckCircle2 size={22} aria-hidden="true" />
          <div>
            <h2>Report received</h2>
            <p>
              <strong>Unverified</strong> · Reference <span className="rc-code">{receipt.reference}</span>
              {' '}· Pending operator review
            </p>
          </div>
        </div>
        <p>
          A report is not a verification and is not sent to railway staff by this demo.
          An operator checks the report and may update the facility record.
        </p>
        <div className="rc-receipt-actions">
          <Link className="rail-btn-primary" href="/railcare/reports">
            View my reports
          </Link>
          <Link className="sr-textbtn" href={`/railcare/stations/${receipt.stationCode}`}>
            Open station support
          </Link>
          <button
            type="button"
            className="sr-textbtn"
            onClick={() => {
              setReceipt(null);
              setDetails('');
              setSharePreferences(false);
            }}
          >
            Submit another report
          </button>
        </div>
      </section>
    );
  }

  return (
    <form className="rc-report-form" onSubmit={submit} noValidate>
      <div className="rc-report-grid">
        <label className="rc-field">
          <span className="sr-label">Station</span>
          <select value={station} onChange={(event) => changeStation(event.target.value)} required>
            {stations.map((option) => (
              <option value={option.code} key={option.code}>
                {option.code} · {option.name}
              </option>
            ))}
          </select>
        </label>

        <label className="rc-field">
          <span className="sr-label">What is wrong?</span>
          <select
            value={reportType}
            onChange={(event) => {
              setReportType(event.target.value);
              setError('');
            }}
          >
            {REPORT_TYPES.map((type) => (
              <option value={type} key={type}>
                {REPORT_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
        </label>

        {reportType === 'missing' ? (
          <label className="rc-field">
            <span className="sr-label">Facility type that is missing</span>
            <select
              value={facilityType}
              onChange={(event) => setFacilityType(event.target.value)}
            >
              {FACILITY_TYPES.map((type) => (
                <option value={type} key={type}>
                  {FACILITY_TYPE_LABELS[type]}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <label className="rc-field">
            <span className="sr-label">Facility</span>
            <select
              value={facilityId}
              onChange={(event) => setFacilityId(event.target.value)}
              required
            >
              <option value="">Choose a facility</option>
              {stationFacilities.map((facility) => (
                <option value={facility.id} key={facility.id}>
                  {facility.name} · {FACILITY_TYPE_LABELS[facility.type] || facility.type}
                </option>
              ))}
            </select>
            {!stationFacilities.length ? (
              <span className="rc-field-note">
                No facilities are listed at this station. Choose “Facility is missing”
                instead, or report from a station page.
              </span>
            ) : null}
          </label>
        )}
      </div>

      <label className="rc-field rc-field-wide">
        <span className="sr-label">What did you see?</span>
        <textarea
          value={details}
          onChange={(event) => setDetails(event.target.value)}
          rows={5}
          maxLength={1000}
          placeholder="What you saw, when, and where. For example: the medical room was locked during station hours on 12 Dec."
          required
        />
        <span className="rc-field-note">{details.length}/1000 characters</span>
      </label>

      {selectedFacility ? (
        <p className="rc-field-note">
          Reporting on <strong>{selectedFacility.name}</strong> at {station}.
        </p>
      ) : null}

      <label className="rc-check">
        <input
          type="checkbox"
          checked={sharePreferences}
          onChange={(event) => setSharePreferences(event.target.checked)}
        />
        <span>
          Include my saved accessibility preferences in this report
          <small>
            Off by default. Only an operator reviewing this report sees them; they are not
            shown on public pages.
          </small>
        </span>
      </label>

      {error ? (
        <p className="rc-form-error" role="alert">
          <AlertTriangle size={15} aria-hidden="true" /> {error}
        </p>
      ) : null}

      <div className="rc-report-actions">
        <button className="rail-btn-primary" type="submit" disabled={submitting}>
          {submitting ? <Loader2 size={15} className="auth-spin" /> : null}
          {submitting ? 'Submitting…' : 'Submit report'}
        </button>
        <span className="rc-field-note">
          Submitted as {receipt ? 'a signed-in passenger' : 'a signed-in passenger'}. Not sent
          to railway staff automatically.
        </span>
      </div>
    </form>
  );
}
