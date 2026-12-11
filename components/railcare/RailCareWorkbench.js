import Link from 'next/link';
import { ArrowUpRight, BadgeInfo, Clock3, Flag, HeartPulse, MapPin, Route } from 'lucide-react';
import { coverageLabel } from '@/lib/railcare/coverage';
import { formatTime } from '@/lib/railcare/format';
import BoardingGuidance from './BoardingGuidance';
import EmergencyContacts from './EmergencyContacts';
import JourneyChecklist from './JourneyChecklist';
import JourneyHeader from './JourneyHeader';
import JourneySelector from './JourneySelector';
import JourneySupportRibbon from './JourneySupportRibbon';
import StationSupportPanel from './StationSupportPanel';

export default function RailCareWorkbench({
  journey,
  sampleTrains,
  preferences = null,
  boardingGuide = null,
}) {
  const stop = journey.selectedStop;
  const sourceLabel = journey.isSampleRoute
    ? 'Sample simulator route'
    : 'Configured provider route';
  const facilities = journey.stops.flatMap((journeyStop) => journeyStop.facilities);
  const hasVerified = facilities.some((facility) => facility.verification.isVerified);
  const allSample = facilities.length > 0 && facilities.every((facility) => facility.isSample);
  const directoryLabel = hasVerified
    ? 'Mixed verification states'
    : allSample
      ? 'Sample records · not verified'
      : 'Unverified records';

  return (
    <div className="site-page sr-shell rc-page rc-overview-layout">
      <header className="site-page-head rc-page-head">
        <span className="sr-label">Passenger support · public directory</span>
        <h1 className="rc-brand-title">
          <span className="rc-brand-badge" aria-hidden="true">
            <HeartPulse strokeWidth={1.6} />
          </span>
          <span className="rc-brand-word">RailCare</span>
          <span className="rc-brand-meta">
            <span>Passenger support</span>
            <span>Health · accessibility · assistance</span>
          </span>
        </h1>
        <p>
          Health, accessibility, and station assistance connected to the train, route,
          and coach you are using.
        </p>
        <div className="rc-page-meta">
          <span>
            <Route size={14} aria-hidden="true" /> {journey.stops.length} stops on this
            journey
          </span>
          <span>
            <BadgeInfo size={14} aria-hidden="true" /> Facility directory: {directoryLabel}
          </span>
          <Link className="sr-textbtn" href={`/railcare/reports/new?station=${stop.code}`}>
            <Flag size={13} aria-hidden="true" /> Report an issue at this stop
          </Link>
          <Link className="sr-textbtn" href="/railcare/health">
            Travel-health library
          </Link>
        </div>
      </header>

      <JourneyHeader journey={journey} />
      <JourneySelector journey={journey} sampleTrains={sampleTrains} />
      <JourneySupportRibbon
        journey={journey}
        selectedStopCode={stop.code}
        preferences={preferences}
      />

      <div className="rc-work rc-overview-work">
        <div className="rc-main">
          <StationSupportPanel
            station={{
              code: stop.code,
              name: stop.name,
              zoneCode: stop.zoneCode,
            }}
            facilities={stop.facilities}
            coverage={stop.coverage}
            coverageRecord={null}
            preferences={preferences}
          />
        </div>

        <aside className="rc-side" aria-label="Journey tools and help">
          <section className="rc-side-panel">
            <div className="rc-side-head">
              <span className="sr-label">Selected stop</span>
              <Link
                className="sr-textbtn"
                href={`/railcare/stations/${stop.code}?train=${journey.train.number}&coach=${journey.coach}`}
              >
                Open station page <ArrowUpRight size={13} aria-hidden="true" />
              </Link>
            </div>
            <h2>
              {stop.name} <span className="rc-code">{stop.code}</span>
            </h2>
            <dl className="rc-side-facts">
              <div>
                <dt>Platform</dt>
                <dd>{stop.platform || 'Not listed'}</dd>
              </div>
              <div>
                <dt>Scheduled</dt>
                <dd>{formatTime(stop.time)}</dd>
              </div>
              <div>
                <dt>Support listed</dt>
                <dd>{coverageLabel(stop.coverage)}</dd>
              </div>
              <div>
                <dt>Journey date</dt>
                <dd>{journey.dateLabel}</dd>
              </div>
            </dl>
          </section>

          <section className="rc-side-panel rc-side-next">
            <span className="sr-label">Next stop on this journey</span>
            {journey.nextStop ? (
              <>
                <h2>
                  {journey.nextStop.name}{' '}
                  <span className="rc-code">{journey.nextStop.code}</span>
                </h2>
                <p>
                  <Clock3 size={14} aria-hidden="true" /> Scheduled{' '}
                  {formatTime(journey.nextStop.time)}
                </p>
                <Link href={`/railcare/stations/${journey.nextStop.code}`}>
                  View station support <ArrowUpRight size={13} aria-hidden="true" />
                </Link>
              </>
            ) : (
              <p>No next stop is listed for this journey.</p>
            )}
          </section>

          <BoardingGuidance
            guide={boardingGuide}
            coach={journey.coach}
            stationName={stop.name}
          />

          <JourneyChecklist journey={journey} preferences={preferences} />

          <EmergencyContacts compact />

          <section className="rc-side-panel rc-prefs-panel">
            <span className="sr-label">Private preferences</span>
            {preferences ? (
              <>
                <p>
                  {preferences.saved
                    ? 'Your accessibility preferences highlight matching facilities. Other listings stay visible.'
                    : 'Save accessibility preferences to highlight matching facilities along this route.'}
                </p>
                <Link className="sr-textbtn" href="/railcare/preferences">
                  Manage preferences
                </Link>
              </>
            ) : (
              <>
                <p>
                  Sign in to save accessibility preferences. They stay private and are
                  never added to a public page.
                </p>
                <Link className="sr-textbtn" href="/login?next=/railcare/preferences">
                  Sign in to save preferences
                </Link>
              </>
            )}
          </section>

          <section className="rc-side-panel rc-source-panel">
            <span className="sr-label">About this data</span>
            <p>
              Route: {sourceLabel}. Facility records are a separate source and are not
              implied verified by the route feed.
            </p>
            <p>
              Sample records stay labelled as sample and not verified until an operator
              checks them.
            </p>
            <Link className="sr-textbtn" href="/railcare/directory">
              <MapPin size={13} aria-hidden="true" /> Browse every station
            </Link>
          </section>
        </aside>
      </div>

      {stop.coverage?.gaps?.length ? (
        <p className="rc-page-gap-note">
          {stop.name} has {stop.coverage.gaps.length} unlisted minimum support need
          {stop.coverage.gaps.length === 1 ? '' : 's'}. A missing listing is a coverage
          gap, not confirmation that the facility is absent.
        </p>
      ) : null}
    </div>
  );
}
