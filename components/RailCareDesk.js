'use client';

import { useMemo, useState } from 'react';
import { Accessibility, Activity, BadgeInfo, Check, Clock3, Cross, MapPin, Search, ShieldAlert, Stethoscope } from 'lucide-react';

const FACILITIES = [
  { station: 'NDLS', name: 'New Delhi', kind: 'Medical room', place: 'Ajmeri Gate concourse · near Platform 16', status: 'Open', hours: '24 hours', icon: Stethoscope, note: 'First aid and medical assistance desk' },
  { station: 'NDLS', name: 'New Delhi', kind: 'Wheelchair assistance', place: 'Enquiry office · Platform 1 entrance', status: 'Available', hours: 'Request at help desk', icon: Accessibility, note: 'Ask station staff for assistance' },
  { station: 'KOTA', name: 'Kota Junction', kind: 'Accessible access', place: 'Main entrance · Platforms 1–4', status: 'Listed', hours: 'Lift access', icon: Accessibility, note: 'Step-free route information' },
  { station: 'BRC', name: 'Vadodara Junction', kind: 'Medical room', place: 'Main concourse · Platform 1', status: 'Listed', hours: 'Availability unverified', icon: Cross, note: 'Confirm location with station staff' },
  { station: 'MMCT', name: 'Mumbai Central', kind: 'Help desk', place: 'Main concourse · Platform 5 side', status: 'Listed', hours: 'Station assistance', icon: ShieldAlert, note: 'Passenger support and directions' },
  { station: 'HWH', name: 'Howrah Junction', kind: 'Accessible access', place: 'New complex · Platforms 21–23', status: 'Listed', hours: 'Lift and ramp access', icon: Accessibility, note: 'Check station signage for current route' },
];

const ROUTE_STOPS = [
  { code: 'NDLS', name: 'New Delhi', time: '16:55', services: 2 },
  { code: 'KOTA', name: 'Kota Junction', time: '21:40', services: 1 },
  { code: 'RTM', name: 'Ratlam Junction', time: '00:45 +1', services: 0 },
  { code: 'BRC', name: 'Vadodara Jn', time: '04:08 +1', services: 1 },
  { code: 'MMCT', name: 'Mumbai Central', time: '08:35 +1', services: 1 },
];

export default function RailCareDesk({ user }) {
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState('All support');
  const [selected, setSelected] = useState('NDLS');
  const [reported, setReported] = useState(false);
  const canReview = user?.permissions?.includes('operations.view');
  const visible = useMemo(() => FACILITIES.filter((f) =>
    (kind === 'All support' || f.kind === kind) &&
    `${f.station} ${f.name} ${f.kind} ${f.place}`.toLowerCase().includes(query.toLowerCase())
  ), [kind, query]);
  const stationFacilities = visible.filter((f) => f.station === selected);

  return (
    <div className="site-page sr-shell railcare-page">
      <header className="site-page-head railcare-head">
        <span className="sr-label">Passenger support · route 12952 · sample directory</span>
        <h1>RailCare</h1>
        <p>Health, accessibility and station assistance, connected to the journey.</p>
      </header>

      <section className="railcare-route" aria-label="Support along the selected journey">
        <div className="railcare-section-head"><div><span className="sr-label">Journey support</span><h2>Facilities along your route</h2></div><span className="railcare-badge"><Activity size={14}/> Illustrative data</span></div>
        <div className="railcare-stops">{ROUTE_STOPS.map((stop, i) => <button type="button" key={stop.code} className={`railcare-stop${selected === stop.code ? ' is-selected' : ''}`} onClick={() => setSelected(stop.code)}><span className="railcare-stop-node">{stop.services ? <Check size={11}/> : <span/>}</span><span className="sr-label">{stop.code}</span><strong>{stop.name}</strong><small>{stop.time}</small><em>{stop.services ? `${stop.services} listed ${stop.services === 1 ? 'service' : 'services'}` : 'No listings yet'}</em></button>)}</div>
      </section>

      <section className="railcare-directory">
        <div className="railcare-directory-head"><div><span className="sr-label">Station support desk · {selected}</span><h2>{ROUTE_STOPS.find(s=>s.code===selected)?.name || selected}</h2><p>Check the station signage or ask railway staff to confirm facility locations.</p></div><div className="railcare-tools"><label className="railcare-search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Find station or service" aria-label="Find station or service"/></label><select value={kind} onChange={e=>setKind(e.target.value)} aria-label="Filter support type"><option>All support</option><option>Medical room</option><option>Wheelchair assistance</option><option>Accessible access</option><option>Help desk</option></select></div></div>
        <div className="railcare-facilities">{stationFacilities.length ? stationFacilities.map((f,i)=>{const Icon=f.icon;return <article className="railcare-facility" key={`${f.station}-${f.kind}-${i}`}><span className="railcare-facility-icon"><Icon size={18}/></span><div className="railcare-facility-main"><div className="railcare-facility-title"><h3>{f.kind}</h3><span className="railcare-status">{f.status}</span></div><p><MapPin size={13}/>{f.place}</p><small>{f.note}</small></div><div className="railcare-hours"><span className="sr-label">Availability</span><strong><Clock3 size={13}/>{f.hours}</strong></div></article>}) : <div className="railcare-empty"><BadgeInfo size={18}/><span>No matching facility listings for {selected}. Try another route stop or filter.</span></div>}</div>
        <div className="railcare-source"><BadgeInfo size={14}/> Sample directory for demonstration. Facility availability and locations are not verified live.</div>
      </section>

      <section className="railcare-help-grid">
        <article className="railcare-help-card"><span className="sr-label">Immediate help</span><h2>Need urgent assistance?</h2><p>Use RailMadad 139 or ask railway staff at the station. For a medical emergency, contact local emergency services.</p><a href="tel:139" className="railcare-call">Call 139 <span>RailMadad</span></a></article>
        <article className="railcare-help-card railcare-report"><span className="sr-label">Facility feedback</span><h2>Report a listing issue</h2><p>Tell us when a listed facility is unavailable or difficult to find. Reports in this demo stay local and are not sent to railway staff.</p><button type="button" className="railcare-report-button" onClick={()=>setReported(true)}>{reported ? <><Check size={15}/> Sample report recorded</> : 'Report an issue'}{!reported && <span>＋</span>}</button>{reported && <small className="railcare-report-note">Reference RC-204 · pending review {canReview ? '· operator review enabled' : ''}</small>}</article>
      </section>
    </div>
  );
}
