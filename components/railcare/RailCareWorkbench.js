import Link from 'next/link';
import {
  ArrowUpRight,
  BookOpenCheck,
  FileText,
  Flag,
  MapPin,
  SlidersHorizontal,
} from 'lucide-react';
import { coverageLabel } from '@/lib/railcare/coverage';
import { formatTime } from '@/lib/railcare/format';
import LayeredLogo from '@/components/LayeredLogo';
import BoardingGuidance from './BoardingGuidance';
import EmergencyContacts from './EmergencyContacts';
import JourneyChecklist from './JourneyChecklist';
import JourneySelector from './JourneySelector';
import JourneySupportRibbon from './JourneySupportRibbon';
import QuickHelpCard from './QuickHelpCard';
import StationSupportPanel from './StationSupportPanel';

const CARE_DESTINATIONS = [
  {
    id: 'directory',
    num: '01',
    verb: 'Browse',
    title: 'Stations',
    line: 'Search facilities, lifts, and medical rooms across stations.',
    href: '/railcare/directory',
    Icon: MapPin,
  },
  {
    id: 'health',
    num: '02',
    verb: 'Read',
    title: 'Travel health',
    line: 'Short reviewed notes for safer rail journeys.',
    href: '/railcare/health',
    Icon: BookOpenCheck,
  },
  {
    id: 'reports',
    num: '03',
    verb: 'Track',
    title: 'Reports',
    line: 'Submit or follow missing and unavailable facility reports.',
    href: '/railcare/reports',
    Icon: FileText,
  },
  {
    id: 'preferences',
    num: '04',
    verb: 'Tailor',
    title: 'Preferences',
    line: 'Highlight step-free, lift, or assistance facilities for you.',
    href: '/railcare/preferences',
    Icon: SlidersHorizontal,
  },
];

export default function RailCareWorkbench({
  journey,
  sampleTrains,
  preferences = null,
  boardingGuide = null,
}) {
  const stop = journey.selectedStop;
  const sourceLabel = journey.isSampleRoute
    ? 'Built-in simulator'
    : 'Configured provider';
  const facilities = journey.stops.flatMap((journeyStop) => journeyStop.facilities);
  const hasVerified = facilities.some((facility) => facility.verification.isVerified);
  const allSample = facilities.length > 0 && facilities.every((facility) => facility.isSample);
  const directoryLabel = hasVerified
    ? 'Mixed verification'
    : allSample
      ? 'Sample · unverified'
      : 'Unverified';

  const queryParams = new URLSearchParams({
    train: journey.train.number,
    date: journey.date,
  });
  if (journey.coach) queryParams.set('coach', journey.coach);
  if (stop?.code) queryParams.set('stop', stop.code);
  const journeyQuery = queryParams.toString();

  return (
    <div className="site-page sr-shell rc-page rc-overview-layout">
      <section className="rc-hero" aria-labelledby="rc-hero-title">
        <div className="rc-hero-copy">
          <div className="sr-record">
            <span className="num">{journey.train.number}</span>
            <span className="dot" aria-hidden="true" />
            <span className="sr-label">{journey.train.name}</span>
            <span className="dot" aria-hidden="true" />
            <span className="sr-label">
              {journey.coach ? `Coach ${journey.coach}` : journey.dateLabel}
            </span>
          </div>

          <LayeredLogo text="RailCare" as="h1" className="rc-hero-logo" />
          <span id="rc-hero-title" className="sr-only">
            RailCare passenger support for train {journey.train.number}
          </span>

          <p className="sr-desc rc-hero-desc">
            Station medical, accessibility, and boarding support along your route.
          </p>

          <div className="rc-hero-actions">
            <QuickHelpCard journey={journey} />
            <Link
              className="sr-textbtn"
              href={`/railcare/stations/${stop.code}?train=${journey.train.number}&coach=${journey.coach}`}
            >
              Open {stop.code} details <ArrowUpRight size={13} aria-hidden="true" />
            </Link>
            <Link className="sr-textbtn" href={`/railcare/reports/new?station=${stop.code}`}>
              <Flag size={13} aria-hidden="true" /> Report issue
            </Link>
          </div>
        </div>

        <aside className="ps-card rc-hero-card" aria-label="Selected stop summary">
          <div className="ps-card-label">
            <span className="sr-label">Selected stop</span>
            <span className="ps-card-num">{stop.code}</span>
          </div>
          <h2>{stop.name}</h2>
          <div className="ps-card-route">
            {stop.platform ? `PF ${stop.platform} · ` : ''}
            {formatTime(stop.time)} · {journey.dateLabel}
          </div>
          <div className="ps-card-stats">
            <div className="ps-stat">
              <span className="v">{stop.support.medical}</span>
              <span className="k">Medical</span>
            </div>
            <div className="ps-stat">
              <span className="v">{stop.support.accessibility}</span>
              <span className="k">Access</span>
            </div>
            <div className="ps-stat">
              <span className="v">{stop.support.assistance}</span>
              <span className="k">Assist</span>
            </div>
            <div className="ps-stat">
              <span className="v">
                {stop.coverage ? `${stop.coverage.met}/${stop.coverage.total}` : '—'}
              </span>
              <span className="k">Listed</span>
            </div>
          </div>
          <div className="ps-card-actions">
            <Link
              href={`/railcare/stations/${stop.code}?train=${journey.train.number}&coach=${journey.coach}`}
            >
              Station page <ArrowUpRight size={13} aria-hidden="true" />
            </Link>
            {journey.nextStop ? (
              <Link href={`/railcare/stations/${journey.nextStop.code}`}>
                Next: {journey.nextStop.code} ({formatTime(journey.nextStop.time)}){' '}
                <ArrowUpRight size={13} aria-hidden="true" />
              </Link>
            ) : (
              <span>{coverageLabel(stop.coverage)}</span>
            )}
          </div>
        </aside>
      </section>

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
            compact
          />
        </div>

        <aside className="rc-side" aria-label="Journey tools and helplines">
          <BoardingGuidance
            guide={boardingGuide}
            coach={journey.coach}
            stationName={stop.name}
            compact
          />

          <JourneyChecklist journey={journey} preferences={preferences} compact />

          <EmergencyContacts compact />
        </aside>
      </div>

      <section className="sr-tools rc-tools" aria-labelledby="rc-tools-title">
        <div className="sr-tools-head">
          <h2 id="rc-tools-title">RailCare tools</h2>
          <div className="meta">
            <span className="sr-label">Four destinations</span>
            <span className="sr-label" aria-hidden="true">/</span>
            <span className="sr-label">Journey-linked</span>
          </div>
        </div>
        <div className="sr-caps rc-caps">
          {CARE_DESTINATIONS.map(({ id, num, verb, title, line, href, Icon }) => (
            <Link className="sr-cap" key={id} href={`${href}?${journeyQuery}`}>
              <span className="sr-cap-top">
                <span className="sr-cap-num">{num}</span>
                <Icon className="sr-cap-ico" size={19} strokeWidth={1.5} aria-hidden="true" />
              </span>
              <span className="sr-cap-verb">{verb}</span>
              <span className="sr-cap-title">{title}</span>
              <span className="sr-cap-line">{line}</span>
              <span className="sr-cap-go">
                Open <ArrowUpRight size={13} aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="rc-source-strip" aria-label="Data sources">
        <div>
          <span className="k">Route</span>
          <span className="v">{sourceLabel}</span>
        </div>
        <div>
          <span className="k">Directory</span>
          <span className="v">{directoryLabel}</span>
        </div>
        <div>
          <span className="k">Emergency</span>
          <span className="v">139 RailMadad · 108 Medical · 112 National</span>
        </div>
      </section>

      <div className="sr-ghost" aria-hidden="true">
        <span>RailCare</span>
      </div>
    </div>
  );
}
