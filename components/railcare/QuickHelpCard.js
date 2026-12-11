'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Check, Copy, Share2, X } from 'lucide-react';
import { buildQuickHelpCard, quickHelpFields } from '@/lib/railcare/share-card';

export default function QuickHelpCard({ journey }) {
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const titleId = useId();
  const closeRef = useRef(null);

  const nextStop = journey.nextStop
    ? `${journey.nextStop.name} (${journey.nextStop.code}) · ${journey.nextStop.time}`
    : '';
  const fields = quickHelpFields({
    trainNumber: journey.train.number,
    trainName: journey.train.name,
    coach: journey.coach,
    nextStop,
    date: journey.dateLabel,
  });
  const text = buildQuickHelpCard({
    trainNumber: journey.train.number,
    trainName: journey.train.name,
    coach: journey.coach,
    nextStop,
    date: journey.dateLabel,
  });

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    closeRef.current?.focus();
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setNotice('Copied to clipboard');
    } catch {
      setNotice('Copy failed. Select the card text and copy it manually.');
    }
  };

  const share = async () => {
    if (!navigator.share) {
      await copy();
      return;
    }
    try {
      await navigator.share({ title: 'RailCare journey card', text });
      setNotice('Shared from your device');
    } catch {
      setNotice('Share cancelled');
    }
  };

  return (
    <>
      <button
        type="button"
        className="rc-quick-open"
        onClick={() => {
          setNotice('');
          setOpen(true);
        }}
      >
        <Share2 size={14} aria-hidden="true" /> Quick-help card
      </button>

      {open ? (
        <div className="rc-modal-backdrop" role="presentation" onClick={() => setOpen(false)}>
          <div
            className="rc-quick-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="rc-quick-head">
              <span className="sr-label">RailCare journey card</span>
              <button
                type="button"
                className="rc-quick-close"
                onClick={() => setOpen(false)}
                aria-label="Close journey card"
                ref={closeRef}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            <h2 id={titleId}>RailCare journey card</h2>

            <dl className="rc-quick-rows">
              <div>
                <dt>Train</dt>
                <dd>{fields.train}</dd>
              </div>
              <div>
                <dt>Coach</dt>
                <dd>{fields.coach}</dd>
              </div>
              <div>
                <dt>Next stop</dt>
                <dd>{fields.nextStop}</dd>
              </div>
              <div>
                <dt>Date</dt>
                <dd>{fields.date}</dd>
              </div>
            </dl>

            <p className="rc-quick-note">
              Only these four details are included. Nothing is sent until you choose to
              share. No name, PNR, seat, preferences, or health details are added.
            </p>

            <div className="rc-quick-actions">
              <button type="button" className="rail-btn-primary" onClick={share}>
                <Share2 size={15} aria-hidden="true" /> Share
              </button>
              <button type="button" className="rail-btn-secondary" onClick={copy}>
                <Copy size={15} aria-hidden="true" /> Copy
              </button>
            </div>

            <p className="rc-quick-status" role="status" aria-live="polite">
              {notice ? (
                <>
                  <Check size={13} aria-hidden="true" /> {notice}
                </>
              ) : (
                'Nothing is sent until you choose to share.'
              )}
            </p>
          </div>
        </div>
      ) : null}
    </>
  );
}
