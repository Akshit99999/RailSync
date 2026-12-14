'use client';

import { useMemo, useSyncExternalStore } from 'react';
import { Check } from 'lucide-react';

const EMPTY = [];

function itemsFor(journey, preferences) {
  const items = [
    { id: 'platform', label: 'Confirm the platform and boarding stop' },
    { id: 'helpdesk', label: 'Save the station help desk contact' },
    { id: 'medicines', label: 'Keep medicines in hand luggage' },
  ];

  if (preferences?.stepFree || preferences?.liftRequired) {
    items.push({ id: 'step_free', label: 'Confirm the step-free route and lift at the boarding station' });
  }
  if (preferences?.wheelchairAssistance) {
    items.push({ id: 'wheelchair', label: 'Request wheelchair assistance before travel' });
  }
  const extra = Number(preferences?.extraBoardingMinutes || 0);
  if (extra > 0) {
    items.push({ id: 'extra_time', label: `Arrive ${extra} minutes earlier for boarding` });
  }
  if (preferences?.hearingSupport) {
    items.push({ id: 'hearing', label: 'Ask staff about visual announcements' });
  }
  if (preferences?.visualSupport) {
    items.push({ id: 'visual', label: 'Ask staff for guided assistance' });
  }

  items.push({
    id: 'share_card',
    label: `Share the quick-help card with a trusted contact if wanted (${journey.train.number})`,
  });

  return items;
}

function createStore(key) {
  let snapshot = EMPTY;
  let loaded = false;
  const listeners = new Set();

  const read = () => {
    if (typeof window === 'undefined') return EMPTY;
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return EMPTY;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((value) => typeof value === 'string') : EMPTY;
    } catch {
      return EMPTY;
    }
  };

  const emit = () => {
    listeners.forEach((listener) => listener());
  };

  const getSnapshot = () => {
    if (!loaded) {
      snapshot = read();
      loaded = true;
    }
    return snapshot;
  };

  const toggle = (id) => {
    const current = getSnapshot();
    snapshot = current.includes(id)
      ? current.filter((value) => value !== id)
      : [...current, id];
    try {
      window.localStorage.setItem(key, JSON.stringify(snapshot));
    } catch {
      // Storage can be unavailable in private modes; the checklist still toggles.
    }
    emit();
  };

  return {
    toggle,
    getSnapshot,
    getServerSnapshot: () => EMPTY,
    subscribe: (listener) => {
      listeners.add(listener);
      const onStorage = (event) => {
        if (event.key === key) {
          snapshot = read();
          loaded = true;
          emit();
        }
      };
      window.addEventListener('storage', onStorage);
      return () => {
        listeners.delete(listener);
        window.removeEventListener('storage', onStorage);
      };
    },
  };
}

export default function JourneyChecklist({ journey, preferences, compact = false }) {
  const key = `railcare.checklist.v1.${journey.train.number}.${journey.date}`;
  const store = useMemo(() => createStore(key), [key]);
  const done = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
  const items = itemsFor(journey, preferences);
  const ready = items.filter((item) => done.includes(item.id)).length;

  return (
    <section className="rc-side-panel rc-checklist" aria-labelledby="rc-checklist-title">
      <div className="rc-side-head">
        <span className="sr-label">Journey checklist</span>
        <span className="rc-progress">
          {ready} of {items.length} ready
        </span>
      </div>
      <h2 id="rc-checklist-title">Before you board</h2>

      <ul className="rc-check-list">
        {items.map((item) => {
          const checked = done.includes(item.id);
          return (
            <li key={item.id}>
              <label className={`rc-check-row${checked ? ' is-done' : ''}`}>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => store.toggle(item.id)}
                />
                <span>{item.label}</span>
                {checked ? <Check size={13} aria-hidden="true" /> : null}
              </label>
            </li>
          );
        })}
      </ul>

      {!compact ? (
        <p className="rc-field-note">
          Saved on this device only. Nothing is booked by ticking these steps.
        </p>
      ) : null}
    </section>
  );
}
