'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut, Trash2, TrainFront, Ticket } from 'lucide-react';
import RoleBadge from '@/components/auth/RoleBadge';
import { useAuth } from '@/components/AuthProvider';

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(String(value).replace(' ', 'T') + (String(value).includes('Z') ? '' : 'Z'));
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function AccountPanel({ user, initialTrains, initialPnrs }) {
  const router = useRouter();
  const { signOut } = useAuth();
  const [trains, setTrains] = useState(initialTrains || []);
  const [pnrs, setPnrs] = useState(initialPnrs || []);
  const [error, setError] = useState('');

  useEffect(() => {
    const marker = `railsync_account_migrated_${user.userId}`;
    try {
      if (localStorage.getItem(marker) === '1') return;
    } catch {
      return;
    }

    const migrate = async () => {
      try {
        const storedTrains = JSON.parse(localStorage.getItem('railsync_watchlist') || '[]');
        const storedPnrs = JSON.parse(localStorage.getItem('railsync_saved_pnrs') || '[]');

        const saveResponses = await Promise.all([
          ...storedTrains.filter((item) => /^\d{5}$/.test(String(item?.trainNumber || ''))).map((item) =>
            fetch('/api/account/saved-trains', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                trainNumber: item.trainNumber,
                trainName: item.trainName || 'Saved train',
                origin: item.origin,
                destination: item.destination,
              }),
            })
          ),
          ...storedPnrs.filter((item) => /^\d{10}$/.test(String(item?.pnrNumber || ''))).map((item) =>
            fetch('/api/account/saved-pnrs', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ pnrNumber: item.pnrNumber, payload: item }),
            })
          ),
        ]);

        const [trainsResponse, pnrsResponse] = await Promise.all([
          fetch('/api/account/saved-trains', { cache: 'no-store' }),
          fetch('/api/account/saved-pnrs', { cache: 'no-store' }),
        ]);
        const trainsData = await trainsResponse.json();
        const pnrsData = await pnrsResponse.json();
        if (trainsData.success) setTrains(trainsData.trains || []);
        if (pnrsData.success) setPnrs(pnrsData.pnrs || []);

        // Keep the marker unset when any save failed so the import is retried
        // on the next visit instead of silently dropping items.
        if (saveResponses.every((response) => response.ok)) {
          localStorage.setItem(marker, '1');
        }
      } catch {
        // A failed device import must not block the account page.
      }
    };

    migrate();
  }, [user.userId]);

  const removeTrain = async (trainNumber) => {
    setError('');
    const response = await fetch(`/api/account/saved-trains?train=${trainNumber}`, { method: 'DELETE' });
    if (!response.ok) {
      setError('Unable to remove that saved train.');
      return;
    }
    setTrains((current) => current.filter((train) => train.train_number !== trainNumber));
    router.refresh();
  };

  const removePnr = async (pnrNumber) => {
    setError('');
    const response = await fetch(`/api/account/saved-pnrs?pnr=${pnrNumber}`, { method: 'DELETE' });
    if (!response.ok) {
      setError('Unable to remove that saved PNR.');
      return;
    }
    setPnrs((current) => current.filter((pnr) => pnr.pnr_number !== pnrNumber));
    router.refresh();
  };

  return (
    <div className="account-page">
      <header className="site-page-head account-head">
        <div>
          <span className="sr-label">Passenger record · MySQL</span>
          <h1>{user.fullName}</h1>
          <p>{user.email}</p>
        </div>
        <div className="account-head-actions">
          <RoleBadge role={user.role} />
          <button type="button" className="rail-btn-secondary text-xs" onClick={signOut}>
            <LogOut size={14} aria-hidden="true" /> Sign out
          </button>
        </div>
      </header>

      <section className="account-strip" aria-label="Account summary">
        <div>
          <span className="sr-label">Member since</span>
          <strong>{formatDate(user.createdAt)}</strong>
        </div>
        <div>
          <span className="sr-label">Saved trains</span>
          <strong>{trains.length}</strong>
        </div>
        <div>
          <span className="sr-label">Saved PNRs</span>
          <strong>{pnrs.length}</strong>
        </div>
        <div>
          <span className="sr-label">Access</span>
          <strong>{user.roleName}</strong>
        </div>
      </section>

      {error ? <p className="auth-error" role="alert">{error}</p> : null}

      <section className="account-section" aria-labelledby="account-trains">
        <div className="account-section-head">
          <h2 id="account-trains"><TrainFront size={17} aria-hidden="true" /> Saved trains</h2>
          <a href="/overview?tab=home" className="sr-textbtn">Find a train</a>
        </div>
        {trains.length ? (
          <div className="account-list">
            {trains.map((train) => (
              <div className="account-row" key={train.train_number}>
                <span className="num">{train.train_number}</span>
                <span className="nm">{train.train_name}</span>
                <span className="rt">{train.origin || '—'} → {train.destination || '—'}</span>
                <button
                  type="button"
                  className="account-remove"
                  onClick={() => removeTrain(train.train_number)}
                  aria-label={`Remove ${train.train_number} from saved trains`}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="account-empty">No saved trains yet. Add one from the running status tools.</p>
        )}
      </section>

      <section className="account-section" aria-labelledby="account-pnrs">
        <div className="account-section-head">
          <h2 id="account-pnrs"><Ticket size={17} aria-hidden="true" /> Saved PNRs</h2>
          <a href="/overview?tab=pnr" className="sr-textbtn">Check a PNR</a>
        </div>
        {pnrs.length ? (
          <div className="account-list">
            {pnrs.map((pnr) => (
              <div className="account-row" key={pnr.pnr_number}>
                <span className="num">{pnr.pnr_number}</span>
                <span className="nm">Reservation record</span>
                <span className="rt">Saved {formatDate(pnr.created_at)}</span>
                <button
                  type="button"
                  className="account-remove"
                  onClick={() => removePnr(pnr.pnr_number)}
                  aria-label={`Remove PNR ${pnr.pnr_number}`}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="account-empty">No saved PNRs yet. Save one from the PNR status screen.</p>
        )}
      </section>
    </div>
  );
}
