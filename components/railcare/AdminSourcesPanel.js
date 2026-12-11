'use client';

import { useState } from 'react';
import { Loader2, Pencil, Plus, X } from 'lucide-react';

const SOURCE_KIND_LABELS = {
  operator: 'Operator',
  station_notice: 'Station notice',
  field_check: 'Field check',
  demo_seed: 'Demo seed',
  provider: 'Provider',
};

const EMPTY = {
  id: '',
  name: '',
  kind: 'operator',
  referenceUrl: '',
  note: '',
  isSample: false,
};

export default function AdminSourcesPanel({ initialSources }) {
  const [sources, setSources] = useState(initialSources || []);
  const [editor, setEditor] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const reload = async () => {
    const response = await fetch('/api/admin/railcare/sources', { cache: 'no-store' });
    const data = await response.json();
    if (response.ok) setSources(data.sources || []);
  };

  const save = async (form) => {
    setError('');
    setBusy('save');
    const editing = editor?.mode === 'edit';
    try {
      const response = await fetch(
        editing ? `/api/admin/railcare/sources/${encodeURIComponent(editor.source.id)}` : '/api/admin/railcare/sources',
        {
          method: editing ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        }
      );
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'The source could not be saved.');
        return;
      }
      setEditor(null);
      setNotice(editing ? 'Source updated.' : 'Source created.');
      await reload();
    } catch {
      setError('Network error while saving the source.');
    } finally {
      setBusy('');
    }
  };

  const archive = async (source) => {
    if (!window.confirm(`Archive source “${source.name}”? This cannot be undone.`)) return;
    setError('');
    setBusy(source.id);
    try {
      const response = await fetch(`/api/admin/railcare/sources/${encodeURIComponent(source.id)}`, {
        method: 'DELETE',
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'The source could not be archived.');
        return;
      }
      setNotice('Source archived.');
      await reload();
    } catch {
      setError('Network error while archiving the source.');
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="rc-admin-panel">
      <div className="rc-admin-toolbar">
        <p className="rc-admin-note">
          Sources describe where facility records come from. A source used by an active
          facility cannot be archived.
        </p>
        <button
          className="rail-btn-primary"
          type="button"
          onClick={() => setEditor({ mode: 'create', source: null })}
        >
          <Plus size={14} aria-hidden="true" /> New source
        </button>
      </div>

      {error ? <p className="auth-error" role="alert">{error}</p> : null}
      {notice ? <p className="rc-admin-notice">{notice}</p> : null}

      <div className="admin-table-wrap">
        <table className="admin-table rc-admin-table">
          <thead>
            <tr>
              <th>Source</th>
              <th>Kind</th>
              <th>Records</th>
              <th>Reference</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {sources.map((source) => (
              <tr key={source.id}>
                <td data-label="Source">
                  <strong>{source.name}</strong>
                  <span className="admin-mono">{source.id}</span>
                  {source.isSample ? <span className="rc-admin-tag">SAMPLE</span> : null}
                </td>
                <td data-label="Kind">{SOURCE_KIND_LABELS[source.kind] || source.kind}</td>
                <td data-label="Records">{source.facilityCount} active</td>
                <td data-label="Reference">
                  {source.referenceUrl ? (
                    <a href={source.referenceUrl} target="_blank" rel="noreferrer noopener">
                      Open reference
                    </a>
                  ) : (
                    <span>Not listed</span>
                  )}
                  {source.note ? <span>{source.note}</span> : null}
                </td>
                <td data-label="Actions">
                  <div className="rc-admin-row-actions">
                    <button
                      type="button"
                      className="sr-textbtn"
                      onClick={() => setEditor({ mode: 'edit', source })}
                    >
                      <Pencil size={13} aria-hidden="true" /> Edit
                    </button>
                    <button
                      type="button"
                      className="rc-admin-danger-link"
                      onClick={() => archive(source)}
                      disabled={busy === source.id}
                    >
                      {busy === source.id ? 'Archiving…' : 'Archive'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editor ? (
        <div className="rc-modal-backdrop" role="presentation" onClick={() => setEditor(null)}>
          <div
            className="rc-admin-editor rc-admin-editor-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="rc-source-editor-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="rc-admin-editor-head">
              <div>
                <span className="sr-label">RailCare source</span>
                <h2 id="rc-source-editor-title">
                  {editor.mode === 'edit' ? 'Edit source' : 'New source'}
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

            <SourceForm
              initial={
                editor.source
                  ? {
                      id: editor.source.id,
                      name: editor.source.name,
                      kind: editor.source.kind,
                      referenceUrl: editor.source.referenceUrl || '',
                      note: editor.source.note || '',
                      isSample: editor.source.isSample,
                    }
                  : EMPTY
              }
              editing={editor.mode === 'edit'}
              busy={busy === 'save'}
              onSubmit={save}
              onCancel={() => setEditor(null)}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}

function SourceForm({ initial, editing, busy, onSubmit, onCancel }) {
  const [form, setForm] = useState(initial);
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));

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
          <span className="sr-label">Source ID</span>
          <input
            value={form.id}
            onChange={(event) => set('id', event.target.value.toLowerCase())}
            maxLength={32}
            pattern="[a-z0-9][a-z0-9-]{1,31}"
            required
            disabled={editing}
          />
          <span className="rc-field-note">Lowercase letters, numbers, and dashes.</span>
        </label>

        <label className="rc-field">
          <span className="sr-label">Kind</span>
          <select value={form.kind} onChange={(event) => set('kind', event.target.value)}>
            {Object.entries(SOURCE_KIND_LABELS).map(([value, label]) => (
              <option value={value} key={value}>
                {label}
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
          <span className="sr-label">Reference URL</span>
          <input
            value={form.referenceUrl}
            onChange={(event) => set('referenceUrl', event.target.value)}
            maxLength={255}
            placeholder="https://"
          />
        </label>

        <label className="rc-field rc-field-wide">
          <span className="sr-label">Note</span>
          <input
            value={form.note}
            onChange={(event) => set('note', event.target.value)}
            maxLength={255}
          />
        </label>
      </div>

      <label className="rc-check rc-check-inline">
        <input
          type="checkbox"
          checked={form.isSample}
          onChange={(event) => set('isSample', event.target.checked)}
        />
        <span>Sample source</span>
      </label>

      <div className="rc-admin-form-actions">
        <button className="rail-btn-primary" type="submit" disabled={busy}>
          {busy ? <Loader2 size={15} className="auth-spin" /> : null}
          {editing ? 'Save source' : 'Create source'}
        </button>
        <button type="button" className="sr-textbtn" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
