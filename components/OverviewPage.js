'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Calculator,
  ChevronDown,
  Gauge,
  Map as MapIcon,
  Search,
  Ticket,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import TrainCoach3D from './TrainCoach3D';
import GuardTailboard3D from './GuardTailboard3D';

const ARROW_RIGHT = (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14" />
    <path d="m12 5 7 7-7 7" />
  </svg>
);

const ARROW_UP_RIGHT = (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M7 7h10v10" />
    <path d="M7 17 17 7" />
  </svg>
);

const LOCO_GLYPH = (
  <svg width="27" height="15" viewBox="0 0 26 15" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2 11V5.5h4.5L9.5 2h7l3 3.5H23V11z" />
    <path d="M7 5.5h11" />
    <circle cx="7" cy="11.6" r="1.5" />
    <circle cx="18" cy="11.6" r="1.5" />
  </svg>
);

const TRAINS = {
  12952: {
    num: '12952',
    name: 'Tejas Rajdhani Express',
    days: 'Daily',
    km: '1,384 km',
    dur: '15h 40m',
    traction: 'WAP-7 + LHB formation',
    stops: [
      { code: 'NDLS', name: 'New Delhi', arr: '', dep: '16:55', day: 1, pf: 5, km: '0 km' },
      { code: 'KOTA', name: 'Kota Junction', arr: '21:30', dep: '21:40', day: 1, pf: 2, km: '465 km' },
      { code: 'RTM', name: 'Ratlam Junction', arr: '00:35', dep: '00:45', day: 2, pf: 1, km: '719 km' },
      { code: 'BRC', name: 'Vadodara Jn', arr: '03:58', dep: '04:08', day: 2, pf: 3, km: '1,041 km' },
      { code: 'ST', name: 'Surat', arr: '05:38', dep: '05:43', day: 2, pf: 2, km: '1,170 km' },
      { code: 'MMCT', name: 'Mumbai Central', arr: '08:35', dep: '', day: 2, pf: 1, km: '1,384 km' },
    ],
    formation: ['EOG', 'H1', 'A1', 'A2', 'A3', 'A4', 'B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'PC', 'S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'EOG'],
  },
  12301: {
    num: '12301',
    name: 'Howrah Rajdhani Express',
    days: 'Daily',
    km: '1,451 km',
    dur: '17h 10m',
    traction: 'WAP-7 + LHB formation',
    stops: [
      { code: 'HWH', name: 'Howrah Jn', arr: '', dep: '16:50', day: 1, pf: 9, km: '0 km' },
      { code: 'ASN', name: 'Asansol Jn', arr: '19:31', dep: '19:33', day: 1, pf: 3, km: '200 km' },
      { code: 'GAYA', name: 'Gaya Jn', arr: '22:45', dep: '22:50', day: 1, pf: 2, km: '450 km' },
      { code: 'DDU', name: 'Pt DD Upadhyaya', arr: '01:30', dep: '01:40', day: 2, pf: 4, km: '650 km' },
      { code: 'CNB', name: 'Kanpur Central', arr: '05:55', dep: '06:00', day: 2, pf: 1, km: '1,000 km' },
      { code: 'NDLS', name: 'New Delhi', arr: '10:00', dep: '', day: 2, pf: 5, km: '1,451 km' },
    ],
    formation: ['EOG', 'H1', 'A1', 'A2', 'A3', 'A4', 'B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'PC', 'S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'EOG'],
  },
  12002: {
    num: '12002',
    name: 'Bhopal Shatabdi Express',
    days: 'Daily',
    km: '700 km',
    dur: '8h 07m',
    traction: 'WAP-5 + LHB formation',
    stops: [
      { code: 'NDLS', name: 'New Delhi', arr: '', dep: '06:00', day: 1, pf: 3, km: '0 km' },
      { code: 'AGC', name: 'Agra Cantt', arr: '07:44', dep: '07:46', day: 1, pf: 1, km: '195 km' },
      { code: 'GWL', name: 'Gwalior Jn', arr: '09:23', dep: '09:25', day: 1, pf: 2, km: '313 km' },
      { code: 'JHS', name: 'Jhansi Jn', arr: '10:45', dep: '10:50', day: 1, pf: 1, km: '403 km' },
      { code: 'BINA', name: 'Bina Jn', arr: '12:05', dep: '12:07', day: 1, pf: 3, km: '538 km' },
      { code: 'RKMP', name: 'Rani Kamalapati', arr: '14:07', dep: '', day: 1, pf: 4, km: '700 km' },
    ],
    formation: ['EOG', 'E1', 'C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', 'C9', 'C10', 'C11', 'C12', 'PC', 'EOG'],
  },
  22436: {
    num: '22436',
    name: 'Vande Bharat Express',
    days: 'Mon–Sat',
    km: '759 km',
    dur: '8h 00m',
    traction: 'Underslung traction + chair car',
    stops: [
      { code: 'NDLS', name: 'New Delhi', arr: '', dep: '06:00', day: 1, pf: 5, km: '0 km' },
      { code: 'GZB', name: 'Ghaziabad', arr: '06:41', dep: '06:43', day: 1, pf: 2, km: '55 km' },
      { code: 'CNB', name: 'Kanpur Central', arr: '09:05', dep: '09:10', day: 1, pf: 1, km: '440 km' },
      { code: 'PRYJ', name: 'Prayagraj Jn', arr: '11:20', dep: '11:25', day: 1, pf: 3, km: '634 km' },
      { code: 'BOY', name: 'Bhadohi', arr: '12:35', dep: '12:37', day: 1, pf: 1, km: '700 km' },
      { code: 'BSB', name: 'Varanasi Jn', arr: '14:00', dep: '', day: 1, pf: 4, km: '759 km' },
    ],
    formation: ['DTC', 'C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', 'C9', 'C10', 'C11', 'C12', 'C13', 'C14', 'DTC'],
  },
};

const TOOLS = [
  { id: 'live', num: '01', verb: 'Track', title: 'Running status', line: 'Position, delay and next halt for a train number.', Icon: Activity },
  { id: 'search', num: '02', verb: 'Compare', title: 'Find trains', line: 'Departure, arrival and duration between two stations.', Icon: Search },
  { id: 'station-board', num: '03', verb: 'Board', title: 'Station board', line: 'Arrivals and departures by platform for a station.', Icon: MapIcon },
  { id: 'pnr', num: '04', verb: 'Reserve', title: 'PNR status', line: 'Coach, berth and chart state for a 10-digit PNR.', Icon: Ticket },
  { id: 'fare-calculator', num: '05', verb: 'Quote', title: 'Fare estimate', line: 'Estimated fare by class for a route and distance.', Icon: Calculator },
  { id: 'dashboard', num: '06', verb: 'Operate', title: 'Operations desk', line: 'Zone punctuality, caution orders and active rakes.', Icon: Gauge },
];

const DEPARTURES = [
  { time: '16:55', num: '12952', name: 'Tejas Rajdhani Express', to: 'Mumbai Central', pf: 'PF 5', status: 'On time', aspect: '' },
  { time: '17:10', num: '12002', name: 'Bhopal Shatabdi Express', to: 'Rani Kamalapati', pf: 'PF 3', status: 'On time', aspect: '' },
  { time: '17:25', num: '22436', name: 'Vande Bharat Express', to: 'Varanasi Jn', pf: 'PF 12', status: '+6 min', aspect: 'a' },
  { time: '18:05', num: '12301', name: 'Howrah Rajdhani Express', to: 'Howrah Jn', pf: 'PF 9', status: '+14 min', aspect: 'a' },
];

function classFor(code) {
  if (code === 'EOG') return 'End-on generation';
  if (code === 'PC') return 'Pantry car';
  if (code === 'DTC') return 'Driving trailer';
  if (code === 'H1') return 'First AC';
  if (code === 'E1') return 'Executive chair car';
  if (code.charAt(0) === 'A') return 'AC 2 tier';
  if (code.charAt(0) === 'B') return 'AC 3 tier';
  if (code.charAt(0) === 'S') return 'Sleeper';
  if (code.charAt(0) === 'C') return 'Chair car';
  return 'Coach';
}

export default function OverviewPage({ onNavigate, onTrackTrain }) {
  const { watchlist, addToWatchlist, removeFromWatchlist } = useApp();
  const [trainNumber, setTrainNumber] = useState('12952');
  const [stopIdx, setStopIdx] = useState(0);
  const [pinned, setPinned] = useState(false);
  const [flash, setFlash] = useState(false);
  const [coach, setCoach] = useState('B2');
  const [lookupValue, setLookupValue] = useState('12952');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [hint, setHint] = useState('Five digits. Sample trains start at 12952.');
  const [hintError, setHintError] = useState(false);
  const [saveValue, setSaveValue] = useState('12952');
  const [saveHint, setSaveHint] = useState('');

  const ribbonRef = useRef(null);
  const trackRef = useRef(null);
  const markerRef = useRef(null);
  const pinnedRef = useRef(false);
  const stopIdxRef = useRef(0);
  const firstRender = useRef(true);

  const train = TRAINS[trainNumber] || TRAINS[12952];
  const stop = train.stops[stopIdx] || train.stops[0];
  const origin = train.stops[0];
  const destination = train.stops[train.stops.length - 1];
  const travel = (progress) => {
    const el = trackRef.current;
    if (!el) return;
    const max = Math.max(0, el.clientWidth - 42);
    const x = max * Math.max(0, Math.min(1, progress));
    if (markerRef.current) markerRef.current.style.transform = `translateX(${x.toFixed(1)}px)`;
  };

  /* scroll-linked route exploration */
  useEffect(() => {
    const node = ribbonRef.current;
    if (!node || typeof window === 'undefined') return undefined;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;

    /* Map the ribbon's position in the viewport to route progress.
       Native scroll only — the reader keeps the scrollbar. */
    const measure = () => {
      if (pinnedRef.current) return;
      const docTop = node.getBoundingClientRect().top + window.scrollY;
      const start = Math.max(0, docTop - window.innerHeight * 0.9);
      const progress = Math.min(1, Math.max(0, (window.scrollY - start) / 900));
      travel(progress);
      const next = Math.round(progress * 5);
      if (next !== stopIdxRef.current) {
        stopIdxRef.current = next;
        setStopIdx(next);
      }
    };

    const queue = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        measure();
      });
    };

    if (!reduce) {
      window.addEventListener('scroll', queue, { passive: true });
      window.addEventListener('resize', queue);
      measure();
    }

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
    };
  }, []);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return undefined;
    }
    setFlash(true);
    const timer = setTimeout(() => setFlash(false), 140);
    return () => clearTimeout(timer);
  }, [stopIdx]);

  useEffect(() => {
    stopIdxRef.current = stopIdx;
    travel(stopIdx / 5);
  }, [stopIdx]); // eslint-disable-line react-hooks/exhaustive-deps

  const selectStop = (index) => {
    setStopIdx(index);
    setPinned(true);
    pinnedRef.current = true;
    travel(index / 5);
  };

  const followScroll = () => {
    setPinned(false);
    pinnedRef.current = false;
  };

  const submitLookup = (event) => {
    event.preventDefault();
    const value = lookupValue.trim();
    setHintError(false);
    if (!/^\d{5}$/.test(value)) {
      setHintError(true);
      setHint('Enter a five-digit train number.');
      return;
    }
    if (!TRAINS[value]) {
      setHintError(true);
      setHint(`No sample record for ${value}. Try 12952, 12301, 12002 or 22436.`);
      return;
    }
    setLookupLoading(true);
    setHint('Checking…');
    window.setTimeout(() => {
      setTrainNumber(value);
      setStopIdx(0);
      setPinned(false);
      pinnedRef.current = false;
      setCoach('B2');
      setLookupLoading(false);
      setHint(`Loaded ${TRAINS[value].num} · ${TRAINS[value].name}.`);
    }, 500);
  };

  const submitSave = (event) => {
    event.preventDefault();
    setSaveHint('');
    const value = saveValue.trim();
    if (!/^\d{5}$/.test(value) || !TRAINS[value]) {
      setSaveHint('Enter a sample train number to save it.');
      return;
    }
    const t = TRAINS[value];
    addToWatchlist({
      trainNumber: t.num,
      trainName: t.name,
      origin: t.stops[0].code,
      destination: t.stops[t.stops.length - 1].code,
      category: t.name.split(' ')[0],
    });
    setSaveHint(`${t.num} saved.`);
  };

  const savedCount = watchlist.length;
  const selectedCoachIndex = train.formation.indexOf(coach);

  return (
    <div className="sr-shell">
      <section className="sr-hero" aria-labelledby="overview-title">
        <TrainCoach3D className="sr-orb" trainNumber={train.num} />
        <div className="sr-inner">
          <div>
            <div className="sr-record">
              <span className="num">{train.num}</span>
              <span className="dot" aria-hidden="true" />
              <span className="sr-label">{train.name}</span>
              <span className="dot" aria-hidden="true" />
              <span className="sr-label">{train.days}</span>
            </div>

            <h1 className="sr-codes" id="overview-title">
              <span className="sr-code-row">
                <span className="sr-code-big">{origin.code}</span>
                <span className="sr-code-meta">
                  <b>{origin.name}</b>
                  <span>Dep {origin.dep} · PF {origin.pf}</span>
                </span>
              </span>
              <span className="sr-joint" aria-hidden="true">
                <i />
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 5v14" />
                  <path d="m19 12-7 7-7-7" />
                </svg>
              </span>
              <span className="sr-code-row">
                <span className="sr-code-big sr-grad">{destination.code}</span>
                <span className="sr-code-meta">
                  <b>{destination.name}</b>
                  <span>
                    Arr {destination.arr}
                    {destination.day > 1 ? ` · +${destination.day - 1} day` : ''}
                  </span>
                </span>
              </span>
            </h1>

            <p className="sr-desc">
              Running status, halt times and platform for any train on the network.
            </p>

            <div className="sr-facts">
              <div className="sr-fact">
                <span className="v">{train.km}</span>
                <span className="k">Distance</span>
              </div>
              <div className="sr-fact">
                <span className="v">{train.dur}</span>
                <span className="k">Journey</span>
              </div>
              <div className="sr-fact">
                <span className="v">{train.stops.length}</span>
                <span className="k">Halts</span>
              </div>
            </div>

            <form className="sr-form" onSubmit={submitLookup} noValidate>
              <label className="sr-label" htmlFor="train-no">
                Train number
              </label>
              <div className="sr-field">
                <input
                  id="train-no"
                  inputMode="numeric"
                  maxLength={5}
                  autoComplete="off"
                  placeholder="e.g. 12952"
                  value={lookupValue}
                  aria-invalid={hintError}
                  aria-describedby="train-no-hint"
                  onChange={(event) => {
                    setLookupValue(event.target.value.replace(/\D/g, ''));
                    if (hintError) {
                      setHintError(false);
                      setHint('Five digits. Sample trains start at 12952.');
                    }
                  }}
                />
                <button className="sr-btn sr-btn-primary" type="submit" disabled={lookupLoading}>
                  {lookupLoading ? 'Checking…' : 'Check status'}
                  {!lookupLoading && ARROW_RIGHT}
                </button>
              </div>
              <p className={`sr-hint${hintError ? ' err' : ''}`} id="train-no-hint" aria-live="polite">
                {hint}
              </p>
              <div className="sr-quick-trains" role="group" aria-label="Sample train presets">
                {Object.values(TRAINS).map((item) => (
                  <button
                    key={item.num}
                    type="button"
                    className={`sr-quick-pill${trainNumber === item.num ? ' is-active' : ''}`}
                    onClick={() => {
                      setLookupValue(item.num);
                      setTrainNumber(item.num);
                      setStopIdx(0);
                      setPinned(false);
                      pinnedRef.current = false;
                      setCoach(item.formation[1] || item.formation[0]);
                      setHintError(false);
                      setHint(`Loaded ${item.num} · ${item.name}.`);
                    }}
                  >
                    <span className="num">{item.num}</span>
                    <span className="nm">{item.name.split(' ')[0]}</span>
                  </button>
                ))}
              </div>
            </form>

            <div className="sr-links">
              <button type="button" className="sr-textbtn" onClick={() => onNavigate('search')}>
                Search between stations {ARROW_UP_RIGHT}
              </button>
              <button type="button" className="sr-textbtn" onClick={() => onNavigate('pnr')}>
                Check a PNR {ARROW_UP_RIGHT}
              </button>
            </div>
          </div>
        </div>

        <div className="sr-ribbon" ref={ribbonRef}>
          <div className="sr-ribbon-head">
            <div className="l">
              <span className="sr-label" style={{ color: 'var(--text-muted)' }}>
                Route · {train.num}
              </span>
              <span className="sr-signal" aria-hidden="true" />
              <span className="sr-label">Six halts</span>
            </div>
            <div className="r">
              <span className="sr-sched-mode" style={{ display: 'inline' }}>
                {pinned ? 'Pinned' : 'Following scroll'}
              </span>
              <button
                type="button"
                className={`sr-follow${pinned ? ' on' : ''}`}
                onClick={followScroll}
              >
                Follow scroll {ARROW_RIGHT}
              </button>
            </div>
          </div>

          <div className="sr-track-wrap">
            <div className="sr-track" ref={trackRef}>
              <span className="sr-line" aria-hidden="true" />
              {train.stops.map((item, index) => (
                <button
                  type="button"
                  key={`${train.num}-${item.code}`}
                  className={[
                    'sr-stop',
                    index === 0 || index === train.stops.length - 1 ? 'end' : '',
                    index === train.stops.length - 1 ? 'last' : '',
                    index === stopIdx && pinned ? 'pinned' : '',
                    index === stopIdx && !pinned ? 'exploring' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  aria-pressed={index === stopIdx && pinned}
                  onClick={() => selectStop(index)}
                >
                  <span className="sr-node" aria-hidden="true" />
                  <span className="sr-stop-body">
                    <span className="sr-stop-code">{item.code}</span>
                    <span className="sr-stop-name">{item.name}</span>
                    <span className="sr-stop-time">
                      {item.dep || item.arr}
                      {item.day > 1 ? <em>+{item.day - 1}</em> : null}
                    </span>
                  </span>
                </button>
              ))}
              <div className="sr-marker" ref={markerRef} aria-hidden="true">
                {LOCO_GLYPH}
              </div>
            </div>
          </div>

          <div className={`sr-sched${pinned ? ' pinned' : ''}${flash ? ' flash' : ''}`}>
            <div className="sr-sched-top">
              <div className="l">
                <span className="sr-label">Schedule</span>
                <span className="sr-signal a" aria-hidden="true" />
                <span className="sr-sched-mode">Train {train.num}</span>
              </div>
              <span className="sr-sched-mode">
                {pinned ? 'Stop pinned' : 'Nearest halt'}
              </span>
            </div>
            <div className="sr-sched-grid">
              <div className="sr-sf">
                <span className="k">Station</span>
                <span className="v">
                  {stop.code} · {stop.name}
                </span>
              </div>
              <div className="sr-sf">
                <span className="k">Arrives</span>
                <span className="v mono">{stop.arr || '—'}</span>
              </div>
              <div className="sr-sf">
                <span className="k">Departs</span>
                <span className="v mono">{stop.dep || '—'}</span>
              </div>
              <div className="sr-sf">
                <span className="k">Day</span>
                <span className="v mono">{stop.day}</span>
              </div>
              <div className="sr-sf">
                <span className="k">Platform</span>
                <span className="v mono">{stop.pf}</span>
              </div>
              <div className="sr-sf">
                <span className="k">From origin</span>
                <span className="v mono">{stop.km}</span>
              </div>
            </div>
          </div>

          <div className="sr-ribbon-foot">
            <span className="sr-label">Illustrative route — not a running update</span>
            <span className="sr-label">Provider key not configured</span>
          </div>
        </div>
      </section>

      <section className="sr-rake-band" aria-labelledby="rake-title">
        <div className="sr-idstrip">
          <div className="l">
            <span className="num">{train.num}</span>
            <span className="nm">{train.name}</span>
            <span className="rt">
              {origin.code} → {destination.code}
            </span>
          </div>
          <button type="button" className="sr-textbtn" onClick={() => onNavigate('live')}>
            Open running status {ARROW_UP_RIGHT}
          </button>
        </div>
        <div className="sr-rake-detail">
          <span className="rd-code">{coach}</span>
          <span className="rd-class">{classFor(coach)}</span>
          <span className="rd-pos">
            Coach {selectedCoachIndex + 2} of {train.formation.length + 1}
          </span>
          <span className="rd-src">{train.traction} · built-in</span>
        </div>
        <div className="sr-stage">
          <div className="sr-catenary" aria-hidden="true" />
          <div className="sr-rake-row" id="rake-title">
            <div className="sr-loco" aria-hidden="true">
              <svg width="26" height="20" viewBox="0 0 26 20" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round">
                <path d="M2 19 13 2l11 17" />
                <path d="M7.5 19 13 9.5 18.5 19" />
              </svg>
            </div>
            {train.formation.map((code, index) => (
              <button
                type="button"
                key={`${code}-${index}`}
                className={`sr-car${code === 'PC' ? ' pc' : ''}${coach === code && selectedCoachIndex === index ? ' sel' : ''}`}
                onClick={() => setCoach(code)}
                aria-pressed={selectedCoachIndex === index}
                aria-label={`Coach ${code}, ${classFor(code)}`}
              >
                <span>{code}</span>
              </button>
            ))}
          </div>
          <div className="sr-rail" aria-hidden="true" />
        </div>
      </section>

      <section className="sr-tools" aria-labelledby="tools-title">
        <div className="sr-tools-head">
          <h2 id="tools-title">Tools</h2>
          <div className="meta">
            <span className="sr-label">Six destinations</span>
            <span className="sr-label" aria-hidden="true">/</span>
            <span className="sr-label">Network wide</span>
          </div>
        </div>
        <div className="sr-caps">
          {TOOLS.map(({ id, num, verb, title, line, Icon }) => (
            <button type="button" className="sr-cap" key={id} onClick={() => onNavigate(id)}>
              <span className="sr-cap-top">
                <span className="sr-cap-num">{num}</span>
                <Icon className="sr-cap-ico" size={19} strokeWidth={1.5} aria-hidden="true" />
              </span>
              <span className="sr-cap-verb">{verb}</span>
              <span className="sr-cap-title">{title}</span>
              <span className="sr-cap-line">{line}</span>
              <span className="sr-cap-go">
                Open {ARROW_UP_RIGHT}
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="sr-band" aria-labelledby="data-title">
        <div className="sr-band-in">
          <div className="sr-band-grid">
            <h2 id="data-title">
              Sample data is <span className="sr-grad">labelled as sample.</span>
            </h2>
            <div className="sr-band-copy">
              <p>
                RailSync reads from the built-in simulator until a RailKit provider key is configured.
                Every screen names the source behind its numbers and the time they were observed.
              </p>
              <ul className="sr-band-list">
                <li>
                  <span className="k">Provider</span>
                  <span className="v">
                    <span className="sr-signal a" aria-hidden="true" /> Not configured
                  </span>
                </li>
                <li>
                  <span className="k">Fallback</span>
                  <span className="v">Built-in simulator</span>
                </li>
                <li>
                  <span className="k">Polling</span>
                  <span className="v">30 s</span>
                </li>
                <li>
                  <span className="k">Booking</span>
                  <span className="v">Demonstration only</span>
                </li>
              </ul>
            </div>
          </div>
          <div className="sr-stats">
            <div className="sr-stat">
              <div className="v">13,240</div>
              <div className="k">Active trains</div>
            </div>
            <div className="sr-stat">
              <div className="v">7,320</div>
              <div className="k">Stations</div>
            </div>
            <div className="sr-stat">
              <div className="v">17</div>
              <div className="k">Zones</div>
            </div>
            <div className="sr-stat">
              <div className="v">91.4%</div>
              <div className="k">Punctuality</div>
            </div>
          </div>
        </div>
      </section>

      <section className="sr-deps" aria-labelledby="deps-title">
        <div className="sr-deps-head">
          <h2 id="deps-title">Departures</h2>
          <div className="right">
            <button type="button" className="sr-station-pick" onClick={() => onNavigate('station-board')}>
              <span className="sr-mono" style={{ fontSize: 11, letterSpacing: '.06em', color: 'var(--text-dim)' }}>
                NDLS
              </span>
              New Delhi
              <ChevronDown size={13} aria-hidden="true" />
            </button>
            <button type="button" className="sr-textbtn" onClick={() => onNavigate('station-board')}>
              Open station board {ARROW_UP_RIGHT}
            </button>
          </div>
        </div>
        <div className="sr-board">
          <div className="sr-row head" aria-hidden="true">
            <span>Time</span>
            <span>Train</span>
            <span>To</span>
            <span>Platform</span>
            <span style={{ justifySelf: 'end' }}>Status</span>
          </div>
          {DEPARTURES.map((row) => (
            <button
              type="button"
              className="sr-row"
              key={row.time}
              onClick={() => onTrackTrain(row.num)}
              aria-label={`Track train ${row.num} ${row.name} to ${row.to}`}
            >
              <span className="sr-time">{row.time}</span>
              <span className="sr-train">
                <span className="num">{row.num}</span>
                <span className="nm">{row.name}</span>
              </span>
              <span className="sr-to">{row.to}</span>
              <span>
                <span className="sr-pf">{row.pf}</span>
              </span>
              <span className="sr-status">
                <span className={`sr-signal${row.aspect ? ` ${row.aspect}` : ''}`} aria-hidden="true" />
                {row.status}
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="sr-close" aria-labelledby="saved-title">
        <div className="sr-close-panel">
          <div className="sr-close-copy">
            <div className="sr-stamp">
              <span className="sr-signal a" aria-hidden="true" />
              <span className="sr-label">Saved trains</span>
            </div>
            <h2 id="saved-title">{savedCount > 0 ? 'Saved trains' : 'Nothing saved yet.'}</h2>
            {savedCount === 0 ? (
              <p>Add a train number to keep its route and status one tap away.</p>
            ) : null}
            {savedCount > 0 ? (
              <div className="sr-saved">
                {watchlist.map((item) => (
                  <div className="sr-saved-row" key={item.trainNumber}>
                    <span className="num">{item.trainNumber}</span>
                    <span className="nm">{item.trainName}</span>
                    <span className="rt">
                      {item.origin} → {item.destination}
                    </span>
                    <button
                      type="button"
                      className="rm"
                      onClick={() => removeFromWatchlist(item.trainNumber)}
                      aria-label={`Remove ${item.trainNumber} from saved trains`}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
            <form className="sr-close-form" onSubmit={submitSave} noValidate>
              <div className="sr-field">
                <input
                  inputMode="numeric"
                  maxLength={5}
                  placeholder="Train number"
                  value={saveValue}
                  onChange={(event) => setSaveValue(event.target.value.replace(/\D/g, ''))}
                  aria-label="Train number to save"
                />
              </div>
              <button className="sr-btn sr-btn-primary" type="submit">
                Save train {ARROW_UP_RIGHT}
              </button>
            </form>
            <p className="sr-hint" aria-live="polite">
              {saveHint}
            </p>
          </div>
          <div className="sr-close-orb">
            <GuardTailboard3D count={savedCount} />
          </div>
        </div>
      </section>

      <div className="sr-ghost" aria-hidden="true">
        <span>RailSync</span>
      </div>
    </div>
  );
}
