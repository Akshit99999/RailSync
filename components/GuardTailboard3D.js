'use client';

/**
 * Interactive 3D ICF Guard Coach Tailboard ('X') plaque replacing the old
 * bottom globe SVG in the Saved Trains panel.
 */
export default function GuardTailboard3D({ count = 0 }) {
  return (
    <div className="sr-tailboard-3d rail-3d" aria-hidden="true">
      <div className="sr-tailboard-plate">
        <div className="sr-tailboard-band" />
        <div className="sr-tailboard-stripes" />
        <div className="sr-tailboard-x">
          <span className="arm a" />
          <span className="arm b" />
        </div>
        <span className="sr-tailboard-lamp" />
        <div className="sr-tailboard-meta">
          <span>LV · SLR</span>
          <span>{count > 0 ? `${count} SAVED` : 'LAST VEHICLE'}</span>
        </div>
      </div>
    </div>
  );
}
