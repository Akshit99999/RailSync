import Link from 'next/link';
import { matchPreferences } from '@/lib/railcare/access';
import { coverageTone } from '@/lib/railcare/coverage';
import { formatTime } from '@/lib/railcare/format';

function stopHref(journey, stopCode) {
  const params = new URLSearchParams({
    train: journey.train.number,
    date: journey.date,
    stop: stopCode,
  });
  if (journey.coach) params.set('coach', journey.coach);
  return `/railcare?${params.toString()}`;
}

export default function JourneySupportRibbon({ journey, selectedStopCode, preferences = null }) {
  return (
    <section className="rc-route-section" aria-labelledby="rc-route-title">
      <div className="rc-section-head">
        <div className="rc-route-head-meta">
          <span className="sr-label" id="rc-route-title">
            Route · {journey.train.number}
          </span>
          <span className="sr-signal" aria-hidden="true" />
          <span className="sr-label">{journey.stops.length} halts</span>
        </div>
        <span className="rc-section-note">Select a stop</span>
      </div>

      <nav className="rc-ribbon" aria-label="Support along this journey">
        {journey.stops.map((stop) => {
          const selected = stop.code === selectedStopCode;
          const tone = coverageTone(stop.coverage);
          const matches = preferences
            ? stop.facilities.filter((facility) => matchPreferences(facility, preferences).matched)
                .length
            : 0;
          const listed = stop.coverage ? `${stop.coverage.met}/${stop.coverage.total}` : '0/5';
          return (
            <Link
              key={stop.code}
              href={stopHref(journey, stop.code)}
              className={`rc-stop${selected ? ' is-selected' : ''}`}
              aria-current={selected ? 'true' : undefined}
            >
              <span className={`rc-stop-node rc-stop-node-${tone}`} aria-hidden="true" />
              <span className="rc-stop-code">{stop.code}</span>
              <strong className="rc-stop-name">{stop.name}</strong>
              <span className="rc-stop-time">
                {formatTime(stop.time)}
                {stop.platform ? <em> · PF {stop.platform}</em> : null}
              </span>
              <span className="rc-stop-support">
                <span>{stop.support.medical} med</span>
                <span>{stop.support.accessibility} acc</span>
                <span>{stop.support.assistance} help</span>
              </span>
              <span className={`rc-stop-coverage rc-stop-coverage-${tone}`}>
                {listed} listed
                {matches ? ` · ${matches} match` : ''}
              </span>
            </Link>
          );
        })}
      </nav>
    </section>
  );
}
