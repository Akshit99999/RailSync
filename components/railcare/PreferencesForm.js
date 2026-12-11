'use client';

import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react';
import { EXTRA_BOARDING_OPTIONS } from '@/lib/railcare/constants';

const OPTIONS = [
  {
    key: 'stepFree',
    label: 'Step-free access',
    hint: 'Highlight entrances, ramps, and routes that avoid stairs.',
  },
  {
    key: 'liftRequired',
    label: 'Lift availability',
    hint: 'Highlight lifts between the concourse and platforms.',
  },
  {
    key: 'wheelchairAssistance',
    label: 'Wheelchair assistance',
    hint: 'Highlight where wheelchair assistance can be requested.',
  },
  {
    key: 'hearingSupport',
    label: 'Hearing support',
    hint: 'Highlight visual announcements and hearing support points.',
  },
  {
    key: 'visualSupport',
    label: 'Visual support',
    hint: 'Highlight guided assistance and staffed help points.',
  },
];

const EMPTY = {
  stepFree: false,
  liftRequired: false,
  wheelchairAssistance: false,
  hearingSupport: false,
  visualSupport: false,
  extraBoardingMinutes: 0,
};

export default function PreferencesForm({ initialPreferences }) {
  const [values, setValues] = useState({ ...EMPTY, ...initialPreferences });
  const [saved, setSaved] = useState(Boolean(initialPreferences?.saved));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const change = (key, value) => {
    setValues((current) => ({ ...current, [key]: value }));
    setSaved(false);
    setError('');
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const response = await fetch('/api/railcare/preferences', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stepFree: values.stepFree,
          liftRequired: values.liftRequired,
          wheelchairAssistance: values.wheelchairAssistance,
          hearingSupport: values.hearingSupport,
          visualSupport: values.visualSupport,
          extraBoardingMinutes: Number(values.extraBoardingMinutes),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'Your preferences could not be saved.');
        return;
      }
      setValues({ ...EMPTY, ...data.preferences });
      setSaved(true);
    } catch {
      setError('Network error. Check the connection and try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="rc-prefs" onSubmit={submit}>
      <fieldset className="rc-prefs-fieldset">
        <legend className="sr-label">Accessibility and assistance</legend>
        {OPTIONS.map((option) => (
          <label className="rc-check rc-pref-row" key={option.key}>
            <input
              type="checkbox"
              checked={Boolean(values[option.key])}
              onChange={(event) => change(option.key, event.target.checked)}
            />
            <span>
              {option.label}
              <small>{option.hint}</small>
            </span>
          </label>
        ))}
      </fieldset>

      <label className="rc-field rc-pref-time">
        <span className="sr-label">Extra boarding time</span>
        <select
          value={String(values.extraBoardingMinutes ?? 0)}
          onChange={(event) => change('extraBoardingMinutes', Number(event.target.value))}
        >
          {EXTRA_BOARDING_OPTIONS.map((minutes) => (
            <option value={minutes} key={minutes}>
              {minutes === 0 ? 'None' : `${minutes} minutes earlier`}
            </option>
          ))}
        </select>
        <span className="rc-field-note">
          Used only in your journey checklist. It is not shared with the railway.
        </span>
      </label>

      {error ? (
        <p className="rc-form-error" role="alert">
          <AlertTriangle size={15} aria-hidden="true" /> {error}
        </p>
      ) : null}

      <div className="rc-prefs-actions">
        <button className="rail-btn-primary" type="submit" disabled={saving}>
          {saving ? <Loader2 size={15} className="auth-spin" /> : null}
          {saving ? 'Saving…' : 'Save preferences'}
        </button>
        {saved ? (
          <span className="rc-save-note" role="status">
            <CheckCircle2 size={14} aria-hidden="true" /> Saved
          </span>
        ) : (
          <span className="rc-save-note rc-save-note-idle">Not saved yet</span>
        )}
      </div>

      <p className="rc-prefs-privacy">
        Saved to your account. These preferences are private. They are not shown on public
        pages or shared unless you explicitly include them in a report.
      </p>
    </form>
  );
}
