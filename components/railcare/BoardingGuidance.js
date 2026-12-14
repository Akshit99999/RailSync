import { Accessibility, Info, MapPin } from 'lucide-react';
import { formatLastVerified } from '@/lib/railcare/format';

const POSITION_LABELS = {
  front: 'Toward the front of the rake',
  middle: 'Toward the middle of the rake',
  rear: 'Toward the rear of the rake',
  unknown: 'Position not listed',
};

export default function BoardingGuidance({ guide, coach, stationName, compact = false }) {
  if (!guide) {
    return (
      <section className="rc-board-guide rc-board-guide-empty">
        <div className="rc-board-guide-head">
          <span className="sr-label">Boarding · {coach || 'Coach'}</span>
          <h2>Boarding guidance</h2>
        </div>
        <p>
          {compact
            ? `No verified position listed for ${coach || 'this coach'} at ${stationName}.`
            : `No verified coach-position guidance is listed for ${coach || 'this coach'} at ${stationName}. Ask station staff or the help desk for the current platform position.`}
        </p>
      </section>
    );
  }

  const verified = guide.verification.isVerified;

  return (
    <section className="rc-board-guide">
      <div className="rc-board-guide-head">
        <span className="sr-label">Coach and boarding</span>
        <h2>
          Coach {guide.coachCode} at {stationName}
        </h2>
        <span className={`rc-status rc-status-${verified ? 'green' : 'amber'}`}>
          <span className={`rc-dot rc-dot-${verified ? 'green' : 'amber'}`} aria-hidden="true" />
          {verified
            ? formatLastVerified(guide.verification.lastVerifiedAt)
            : guide.isSample
              ? 'SAMPLE · NOT VERIFIED'
              : 'UNVERIFIED GUIDANCE'}
        </span>
      </div>

      <dl className="rc-board-facts">
        <div>
          <dt>Platform</dt>
          <dd>{guide.platform || 'Not listed'}</dd>
        </div>
        <div>
          <dt>Rake position</dt>
          <dd>{POSITION_LABELS[guide.boardFrom] || POSITION_LABELS.unknown}</dd>
        </div>
        <div>
          <dt>Accessible entrance</dt>
          <dd>{guide.accessibleEntrance || 'Not listed'}</dd>
        </div>
        <div>
          <dt>Assistance point</dt>
          <dd>{guide.assistancePoint || 'Not listed'}</dd>
        </div>
      </dl>

      {guide.walkNote ? (
        <p className="rc-board-note">
          <MapPin size={14} aria-hidden="true" /> {guide.walkNote}
        </p>
      ) : null}

      {!compact ? (
        <>
          <p className="rc-board-source">
            <Info size={13} aria-hidden="true" />
            Source: {guide.source.name}
            {guide.source.isSample ? ' · sample guidance' : ''}
          </p>

          <p className="rc-board-access">
            <Accessibility size={14} aria-hidden="true" />
            {verified
              ? 'This guidance has been checked by an operator. Confirm the platform on the station board.'
              : 'This guidance is illustrative. Confirm the platform and assistance point with station staff.'}
          </p>
        </>
      ) : null}
    </section>
  );
}
