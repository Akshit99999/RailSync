import { facilityState, facilityTypeLabel } from '@/lib/railcare/presentation';

const PLATFORM_LABELS = ['1', '2', '3', '4', '5'];

export default function FacilitySchematic({ facilities, stationName, hideEmpty = false }) {
  const mapped = facilities.filter((facility) => facility.map);
  if (!mapped.length) {
    if (hideEmpty) return null;
    return (
      <div className="rc-schematic-empty">
        <span className="sr-label">Station schematic</span>
        <p>
          No reliable location data is available for {stationName}. Use the text
          directions listed with each facility.
        </p>
      </div>
    );
  }

  const anySample = mapped.some((facility) => facility.isSample);

  return (
    <figure className="rc-schematic">
      <div className="rc-schematic-head">
        <span className="sr-label">Station schematic</span>
        <span>{anySample ? 'Sample positions · not to scale' : 'Not to scale'}</span>
      </div>

      <svg
        className="rc-schematic-svg"
        viewBox="0 0 640 260"
        role="img"
        aria-label={`Schematic of mapped RailCare facilities at ${stationName}`}
      >
        <rect x="18" y="18" width="604" height="46" className="rc-schematic-concourse" />
        <text x="30" y="47" className="rc-schematic-label">
          Concourse
        </text>

        {PLATFORM_LABELS.map((platform, index) => {
          const y = 96 + index * 31;
          return (
            <g key={platform}>
              <line x1="18" y1={y} x2="622" y2={y} className="rc-schematic-platform" />
              <text x="30" y={y - 7} className="rc-schematic-label">
                PF {platform}
              </text>
            </g>
          );
        })}

        {mapped.map((facility) => {
          const state = facilityState(facility);
          const cx = 28 + (facility.map.x / 100) * 584;
          const cy = 28 + (facility.map.y / 100) * 200;
          return (
            <g key={facility.id}>
              <circle
                cx={cx}
                cy={cy}
                r="7"
                className={`rc-schematic-dot rc-schematic-dot-${state.tone}`}
              />
              <title>{`${facility.name} · ${facilityTypeLabel(facility.type)} · ${
                facility.platform ? `Platform ${facility.platform}` : facility.zone
              }`}</title>
            </g>
          );
        })}
      </svg>

      <figcaption className="rc-schematic-legend">
        <span><i className="rc-legend-dot rc-legend-green" /> Verified available</span>
        <span><i className="rc-legend-dot rc-legend-amber" /> Unverified or limited</span>
        <span><i className="rc-legend-dot rc-legend-red" /> Verified unavailable</span>
        <span>Schematic is illustrative, not navigation.</span>
      </figcaption>
    </figure>
  );
}
