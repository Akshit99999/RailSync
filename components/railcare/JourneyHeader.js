import QuickHelpCard from './QuickHelpCard';

export default function JourneyHeader({ journey }) {
  const sourceLabel = journey.isSampleRoute
    ? 'Sample journey · simulator'
    : 'Provider route · facilities are not implied verified';

  return (
    <header className="rc-journey-head">
      <div className="rc-journey-identity">
        <span className="sr-label">Journey support · {journey.dateLabel}</span>
        <h2>{journey.train.name}</h2>
        <p>
          <span className="rc-code">{journey.train.number}</span>
          <span>
            {journey.train.origin.name} ({journey.train.origin.code}) →{' '}
            {journey.train.destination.name} ({journey.train.destination.code})
          </span>
        </p>
        <div className="rc-journey-card-action">
          <QuickHelpCard journey={journey} />
        </div>
      </div>

      <div className="rc-journey-facts">
        <div>
          <span className="sr-label">Journey date</span>
          <strong>{journey.dateLabel}</strong>
        </div>
        <div>
          <span className="sr-label">Coach</span>
          <strong>{journey.coach || 'Not selected'}</strong>
        </div>
        <div>
          <span className="sr-label">Route source</span>
          <strong>{sourceLabel}</strong>
        </div>
      </div>

    </header>
  );
}
