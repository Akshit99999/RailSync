'use client';

import { useState } from 'react';
import { Loader2, Pencil, Plus, Search, X } from 'lucide-react';
import {
  ACCESS_TAGS,
  ACCESS_TAG_LABELS,
  FACILITY_STATUSES,
  FACILITY_STATUS_LABELS,
  FACILITY_TYPES,
  FACILITY_TYPE_LABELS,
} from '@/lib/railcare/constants';

const EMPTY_FORM = {
  stationCode: '',
  type: 'help_desk',
  name: '',
  description: '',
  platform: '',
  zone: '',
  directions: '',
  status: 'unknown',
  availabilityNote: '',
  openingHours: '',
  locationConfidence: 'text',
  mapX: '',
  mapY: '',
  mapLevel: '',
  sourceId: '',
  isSample: true,
  isActive: true,
  tags: [],
};

function formFrom(facility) {
  return {
    stationCode: facility.stationCode,
    type: facility.type,
    name: facility.name,
    description: facility.description || '',
    platform: facility.platform || '',
    zone: facility.zone || '',
    directions: facility.directions || '',
    status: facility.status,
    availabilityNote: facility.availabilityNote || '',
    openingHours: facility.openingHours || '',
    locationConfidence: facility.locationConfidence,
    mapX: facility.mapX ?? '',
    mapY: facility.mapY ?? '',
    mapLevel: facility.mapLevel || '',
    sourceId: facility.sourceId,
    isSample: facility.isSample,
    isActive: facility.isActive,
    tags: facility.tags || [],
  };
}

export default function AdminFacilitiesPanel({
  initialFacilities,
  initialTotal,
  initialFilters,
  sources,
  stations,
}) {
  const [facilities, setFacilities] = useState(initialFacilities || []);
  const [total, setTotal] = useState(initialTotal || 0);
  const [filters, setFilters] = useState(initialFilters);
  const [page, setPage] = useState(1);
  const [editor, setEditor] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = async (nextFilters = filters, nextPage = page) => {
    setError('');
    const params = new URLSearchParams({
      q: nextFilters.q || '',
      station: nextFilters.station || '',
      type: nextFilters.type || '',
      status: nextFilters.status || '',
      active: nextFilters.active || 'active',
      page: String(nextPage),
    });
    try {
      const response = await fetch(`/api/admin/railcare/facilities?${params.toString()}`, {
        cache: 'no-store',
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'The facility list could not be loaded.');
        return;
      }
      setFacilities(data.facilities || []);
      setTotal(data.total || 0);
      setPage(nextPage);
      setFilters(nextFilters);
    } catch {
      setError('Network error while loading facilities.');
    }
  };

  const search = (event) => {
    event.preventDefault();
    load(filters, 1);
  };

  const save = async (form) => {
    setError('');
    setBusy('save');
    const editing = editor?.mode === 'edit';
    try {
      const response = await fetch(
        editing
          ? `/api/admin/railcare/facilities/${encodeURIComponent(editor.facility.id)}`
          : '/api/admin/railcare/facilities',
        {
          method: editing ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...form,
            mapX: form.mapX === '' ? null : Number(form.mapX),
            mapY: form.mapY === '' ? null : Number(form.mapY),
          }),
        }
      );
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'The facility could not be saved.');
        return;
      }
      setEditor(null);
      setNotice(editing ? 'Facility updated.' : 'Facility created.');
      await load(filters, editing ? page : 1);
    } catch {
      setError('Network error while saving the facility.');
    } finally {
      setBusy('');
    }
  };

  const archive = async (facility) => {
    if (!window.confirm(`Archive ${facility.name}? Reports and audit references are kept.`)) {
      return;
    }
    setError('');
    setBusy(facility.id);
    try {
      const response = await fetch(
        `/api/admin/railcare/facilities/${encodeURIComponent(facility.id)}`,
        { method: 'DELETE' }
      );
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'The facility could not be archived.');
        return;
      }
      setNotice('Facility archived. Existing reports keep their history.');
      await load(filters, page);
    } catch {
      setError('Network error while archiving the facility.');
    } finally {
      setBusy('');
    }
  };

  const pages = Math.max(1, Math.ceil(total / (initialFilters.limit || 25)));

  return (
    <div className="rc-admin-panel">
      <form className="rc-admin-filters" onSubmit={search}>
        <label className="rc-field">
          <span className="sr-label">Search</span>
          <input
            value={filters.q}
            onChange={(event) => setFilters({ ...filters, q: event.target.value })}
            placeholder="Name, ID, or station"
            maxLength={100}
          />
        </label>
        <label className="rc-field">
          <span className="sr-label">Station</span>
          <input
            value={filters.station}
            onChange={(event) => setFilters({ ...filters, station: event.target.value })}
            placeholder="Any"
            maxLength={10}
          />
        </label>
        <label className="rc-field">
          <span className="sr-label">Type</span>
          <select
            value={filters.type}
            onChange={(event) => setFilters({ ...filters, type: event.target.value })}
          >
            <option value="">Any type</option>
            {FACILITY_TYPES.map((type) => (
              <option value={type} key={type}>
                {FACILITY_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
        </label>
        <label className="rc-field">
          <span className="sr-label">Status</span>
          <select
            value={filters.status}
            onChange={(event) => setFilters({ ...filters, status: event.target.value })}
          >
            <option value="">Any status</option>
            {FACILITY_STATUSES.map((status) => (
              <option value={status} key={status}>
                {FACILITY_STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </label>
        <label className="rc-field">
          <span className="sr-label">Records</span>
          <select
            value={filters.active}
            onChange={(event) => setFilters({ ...filters, active: event.target.value })}
          >
            <option value="active">Active only</option>
            <option value="inactive">Archived only</option>
            <option value="all">All records</option>
          </select>
        </label>
        <div className="rc-admin-filter-actions">
          <button className="rail-btn-secondary" type="submit">
            <Search size={14} aria-hidden="true" /> Filter
          </button>
          <button
            className="rail-btn-primary"
            type="button"
            onClick={() => setEditor({ mode: 'create', facility: null })}
          >
            <Plus size={14} aria-hidden="true" /> New facility
          </button>
        </div>
      </form>

      {error ? (
        <p className="auth-error" role="alert">
          {error}
        </p>
      ) : null}
      {notice ? <p className="rc-admin-notice">{notice}</p> : null}

      <div className="admin-table-wrap">
        <table className="admin-table rc-admin-table">
          <thead>
            <tr>
              <th>Facility</th>
              <th>Station</th>
              <th>Type</th>
              <th>Availability</th>
              <th>Source</th>
              <th>Verification</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {facilities.map((facility) => (
              <tr key={facility.id} className={facility.isActive ? undefined : 'is-archived'}>
                <td data-label="Facility">
                  <strong>{facility.name}</strong>
                  <span className="admin-mono">{facility.id}</span>
                  {facility.isSample ? (
                    <span className="rc-admin-tag">SAMPLE</span>
                  ) : null}
                </td>
                <td data-label="Station">
                  {facility.stationCode}
                  <span>{facility.stationName}</span>
                </td>
                <td data-label="Type">{FACILITY_TYPE_LABELS[facility.type]}</td>
                <td data-label="Availability">
                  {FACILITY_STATUS_LABELS[facility.status]}
                  <span>{facility.openingHours || 'Hours not listed'}</span>
                </td>
                <td data-label="Source">
                  {facility.sourceName}
                  {facility.sourceIsSample ? <span>Sample source</span> : null}
                </td>
                <td data-label="Verification">
                  <span className={`rc-admin-verify rc-admin-verify-${facility.verificationStatus}`}>
                    {facility.verificationStatus}
                  </span>
                  {!facility.isActive ? <span>Archived</span> : null}
                </td>
                <td data-label="Actions">
                  <div className="rc-admin-row-actions">
                    <button
                      type="button"
                      className="sr-textbtn"
                      onClick={() => setEditor({ mode: 'edit', facility })}
                    >
                      <Pencil size={13} aria-hidden="true" /> Edit
                    </button>
                    {facility.isActive ? (
                      <button
                        type="button"
                        className="rc-admin-danger-link"
                        onClick={() => archive(facility)}
                        disabled={busy === facility.id}
                      >
                        {busy === facility.id ? 'Archiving…' : 'Archive'}
                      </button>
                    ) : null}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {!facilities.length ? (
        <p className="account-empty">No facilities match this view.</p>
      ) : null}

      <div className="rc-admin-pagination">
        <span>
          {total} records · page {page} of {pages}
        </span>
        <div>
          <button
            type="button"
            className="sr-textbtn"
            disabled={page <= 1}
            onClick={() => load(filters, page - 1)}
          >
            Previous
          </button>
          <button
            type="button"
            className="sr-textbtn"
            disabled={page >= pages}
            onClick={() => load(filters, page + 1)}
          >
            Next
          </button>
        </div>
      </div>

      {editor ? (
        <div className="rc-modal-backdrop" role="presentation" onClick={() => setEditor(null)}>
          <div
            className="rc-admin-editor"
            role="dialog"
            aria-modal="true"
            aria-labelledby="rc-editor-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="rc-admin-editor-head">
              <div>
                <span className="sr-label">RailCare record</span>
                <h2 id="rc-editor-title">
                  {editor.mode === 'edit' ? 'Edit facility' : 'New facility'}
                </h2>
              </div>
              <button
                type="button"
                className="rc-quick-close"
                onClick={() => setEditor(null)}
                aria-label="Close editor"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            <FacilityForm
              initial={editor.facility ? formFrom(editor.facility) : EMPTY_FORM}
              sources={sources}
              stations={stations}
              busy={busy === 'save'}
              submitLabel={editor.mode === 'edit' ? 'Save changes' : 'Create facility'}
              onSubmit={save}
              onCancel={() => setEditor(null)}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}

function FacilityForm({ initial, sources, stations, busy, submitLabel, onSubmit, onCancel }) {
  const [form, setForm] = useState(initial);
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const toggleTag = (tag) => {
    set(
      'tags',
      form.tags.includes(tag) ? form.tags.filter((value) => value !== tag) : [...form.tags, tag]
    );
  };

  return (
    <form
      className="rc-admin-form"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(form);
      }}
    >
      <div className="rc-admin-form-grid">
        <label className="rc-field">
          <span className="sr-label">Station</span>
          <select
            value={form.stationCode}
            onChange={(event) => set('stationCode', event.target.value)}
            required
          >
            <option value="">Choose a station</option>
            {stations.map((station) => (
              <option value={station.code} key={station.code}>
                {station.code} · {station.name}
              </option>
            ))}
          </select>
        </label>

        <label className="rc-field">
          <span className="sr-label">Facility type</span>
          <select value={form.type} onChange={(event) => set('type', event.target.value)}>
            {FACILITY_TYPES.map((type) => (
              <option value={type} key={type}>
                {FACILITY_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
        </label>

        <label className="rc-field rc-field-wide">
          <span className="sr-label">Name</span>
          <input
            value={form.name}
            onChange={(event) => set('name', event.target.value)}
            maxLength={120}
            required
          />
        </label>

        <label className="rc-field rc-field-wide">
          <span className="sr-label">Description</span>
          <input
            value={form.description}
            onChange={(event) => set('description', event.target.value)}
            maxLength={500}
          />
        </label>

        <label className="rc-field">
          <span className="sr-label">Platform</span>
          <input
            value={form.platform}
            onChange={(event) => set('platform', event.target.value)}
            maxLength={5}
          />
        </label>

        <label className="rc-field">
          <span className="sr-label">Zone</span>
          <input
            value={form.zone}
            onChange={(event) => set('zone', event.target.value)}
            maxLength={60}
          />
        </label>

        <label className="rc-field rc-field-wide">
          <span className="sr-label">Directions</span>
          <input
            value={form.directions}
            onChange={(event) => set('directions', event.target.value)}
            maxLength={500}
          />
        </label>

        <label className="rc-field">
          <span className="sr-label">Availability</span>
          <select value={form.status} onChange={(event) => set('status', event.target.value)}>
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
            value={form.openingHours}
            onChange={(event) => set('openingHours', event.target.value)}
            maxLength={120}
          />
        </label>

        <label className="rc-field rc-field-wide">
          <span className="sr-label">Availability note</span>
          <input
            value={form.availabilityNote}
            onChange={(event) => set('availabilityNote', event.target.value)}
            maxLength={255}
          />
        </label>

        <label className="rc-field">
          <span className="sr-label">Source</span>
          <select
            value={form.sourceId}
            onChange={(event) => set('sourceId', event.target.value)}
            required
          >
            <option value="">Choose a source</option>
            {sources.map((source) => (
              <option value={source.id} key={source.id}>
                {source.name}
                {source.isSample ? ' · sample' : ''}
              </option>
            ))}
          </select>
        </label>

        <label className="rc-field">
          <span className="sr-label">Location confidence</span>
          <select
            value={form.locationConfidence}
            onChange={(event) => set('locationConfidence', event.target.value)}
          >
            <option value="text">Text directions only</option>
            <option value="mapped">Mapped on schematic</option>
          </select>
        </label>

        {form.locationConfidence === 'mapped' ? (
          <>
            <label className="rc-field">
              <span className="sr-label">Map X (0–100)</span>
              <input
                value={form.mapX}
                onChange={(event) => set('mapX', event.target.value)}
                inputMode="decimal"
              />
            </label>
            <label className="rc-field">
              <span className="sr-label">Map Y (0–100)</span>
              <input
                value={form.mapY}
                onChange={(event) => set('mapY', event.target.value)}
                inputMode="decimal"
              />
            </label>
            <label className="rc-field">
              <span className="sr-label">Map level</span>
              <input
                value={form.mapLevel}
                onChange={(event) => set('mapLevel', event.target.value)}
                maxLength={20}
              />
            </label>
          </>
        ) : null}
      </div>

      <fieldset className="rc-admin-tags">
        <legend className="sr-label">Accessibility and service tags</legend>
        {ACCESS_TAGS.map((tag) => (
          <label className="rc-check rc-check-inline" key={tag}>
            <input
              type="checkbox"
              checked={form.tags.includes(tag)}
              onChange={() => toggleTag(tag)}
            />
            <span>{ACCESS_TAG_LABELS[tag]}</span>
          </label>
        ))}
      </fieldset>

      <div className="rc-admin-checks">
        <label className="rc-check rc-check-inline">
          <input
            type="checkbox"
            checked={form.isSample}
            onChange={(event) => set('isSample', event.target.checked)}
          />
          <span>Sample record</span>
        </label>
        <label className="rc-check rc-check-inline">
          <input
            type="checkbox"
            checked={form.isActive}
            onChange={(event) => set('isActive', event.target.checked)}
          />
          <span>Active listing</span>
        </label>
      </div>

      <div className="rc-admin-form-actions">
        <button className="rail-btn-primary" type="submit" disabled={busy}>
          {busy ? <Loader2 size={15} className="auth-spin" /> : null}
          {submitLabel}
        </button>
        <button type="button" className="sr-textbtn" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
