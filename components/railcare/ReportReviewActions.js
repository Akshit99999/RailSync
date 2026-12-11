'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { FACILITY_STATUSES, FACILITY_STATUS_LABELS } from '@/lib/railcare/constants';
import { formatDateTime } from '@/lib/railcare/format';

const CLOSED = ['resolved', 'rejected'];

export default function ReportReviewActions({ report }) {
  const router = useRouter();
  const [note, setNote] = useState(report.reviewNote || '');
  const [updateFacility, setUpdateFacility] = useState(false);
  const [facilityStatus, setFacilityStatus] = useState(report.facility?.status || 'available');
  const [openingHours, setOpeningHours] = useState(report.facility?.openingHours || '');
  const [availabilityNote, setAvailabilityNote] = useState(
    report.facility?.availabilityNote || ''
  );
  const [error, setError] = useState('');
  const [pending, setPending] = useState('');

  if (CLOSED.includes(report.status)) {
    return (
      <div className="rc-queue-closed">
        <span className="sr-label">Review complete</span>
        <p>
          {report.status === 'resolved'
            ? 'This report was resolved and any facility update was applied.'
            : 'This report was rejected. No public record was changed.'}
        </p>
        <p className="rc-field-note">
          Reviewed {formatDateTime(report.reviewedAt) || 'earlier'}
        </p>
      </div>
    );
  }

  const submit = async (action) => {
    setError('');
    if (action !== 'start' && note.trim().length < 3) {
      setError('Add a short review note before resolving or rejecting.');
      return;
    }
    if (action === 'resolve' && updateFacility && !report.facility) {
      setError('This report is not linked to a facility, so nothing can be updated.');
      return;
    }

    setPending(action);
    try {
      const response = await fetch(`/api/operations/railcare/reports/${report.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          note: note.trim(),
          facilityUpdate:
            action === 'resolve' && updateFacility && report.facility
              ? {
                  status: facilityStatus,
                  openingHours: openingHours.trim(),
                  availabilityNote: availabilityNote.trim(),
                }
              : null,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'The review could not be saved.');
        return;
      }
      router.refresh();
    } catch {
      setError('Network error. Check the connection and try again.');
    } finally {
      setPending('');
    }
  };

  return (
    <div className="rc-review-actions">
      <span className="sr-label">Operator action</span>

      {report.status === 'unverified' ? (
        <button
          className="rail-btn-primary"
          type="button"
          onClick={() => submit('start')}
          disabled={Boolean(pending)}
        >
          {pending === 'start' ? <Loader2 size={15} className="auth-spin" /> : null}
          {pending === 'start' ? 'Starting…' : 'Start review'}
        </button>
      ) : (
        <>
          <label className="rc-field">
            <span className="sr-label">Review note (visible to the passenger)</span>
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              rows={3}
              maxLength={500}
              placeholder="What you checked and what you changed."
            />
          </label>

          {report.facility ? (
            <div className="rc-facility-update">
              <label className="rc-check">
                <input
                  type="checkbox"
                  checked={updateFacility}
                  onChange={(event) => setUpdateFacility(event.target.checked)}
                />
                <span>
                  Update the facility record and mark it verified
                  <small>
                    Resolving with an update sets verification to verified and records the
                    verification time on the public listing.
                  </small>
                </span>
              </label>

              {updateFacility ? (
                <div className="rc-facility-update-fields">
                  <label className="rc-field">
                    <span className="sr-label">Availability</span>
                    <select
                      value={facilityStatus}
                      onChange={(event) => setFacilityStatus(event.target.value)}
                    >
                      {FACILITY_STATUSES.map((status) => (
                        <option value={status} key={status}>
                          {FACILITY_STATUS_LABELS[status]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="rc-field">
                    <span className="sr-label">Opening hours</span>
                    <input
                      value={openingHours}
                      onChange={(event) => setOpeningHours(event.target.value)}
                      maxLength={120}
                    />
                  </label>
                  <label className="rc-field rc-field-wide">
                    <span className="sr-label">Availability note</span>
                    <input
                      value={availabilityNote}
                      onChange={(event) => setAvailabilityNote(event.target.value)}
                      maxLength={255}
                    />
                  </label>
                </div>
              ) : null}
            </div>
          ) : null}

          <div className="rc-review-buttons">
            <button
              className="rail-btn-primary"
              type="button"
              onClick={() => submit('resolve')}
              disabled={Boolean(pending)}
            >
              {pending === 'resolve' ? (
                <Loader2 size={15} className="auth-spin" />
              ) : (
                <CheckCircle2 size={15} aria-hidden="true" />
              )}
              Resolve report
            </button>
            <button
              className="rc-btn-danger"
              type="button"
              onClick={() => submit('reject')}
              disabled={Boolean(pending)}
            >
              {pending === 'reject' ? (
                <Loader2 size={15} className="auth-spin" />
              ) : (
                <XCircle size={15} aria-hidden="true" />
              )}
              Reject
            </button>
          </div>
        </>
      )}

      {error ? (
        <p className="rc-form-error" role="alert">
          <AlertTriangle size={15} aria-hidden="true" /> {error}
        </p>
      ) : null}
    </div>
  );
}
