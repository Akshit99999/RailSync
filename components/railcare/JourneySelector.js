import Link from 'next/link';
import { Search, TrainFront } from 'lucide-react';

export default function JourneySelector({ journey, sampleTrains }) {
  return (
    <section className="rc-selector-section" aria-label="Journey lookup">
      <form className="rc-selector" action="/railcare" method="get">
        <label className="rc-field">
          <span className="sr-label">Train</span>
          <span className="rc-field-input">
            <TrainFront size={15} aria-hidden="true" />
            <input
              name="train"
              defaultValue={journey.train.number}
              list="rc-sample-trains"
              inputMode="numeric"
              maxLength={5}
              pattern="[0-9]{5}"
              placeholder="12952"
              aria-label="Five-digit train number"
              required
            />
          </span>
        </label>

        <label className="rc-field">
          <span className="sr-label">Date</span>
          <input
            className="rc-text-input"
            name="date"
            defaultValue={journey.date}
            placeholder="DD-MM-YYYY"
            inputMode="numeric"
            maxLength={10}
            aria-label="Journey date DD-MM-YYYY"
            required
          />
        </label>

        <label className="rc-field">
          <span className="sr-label">Coach</span>
          <select name="coach" defaultValue={journey.coach} aria-label="Coach">
            {journey.coaches.length ? (
              journey.coaches.map((coach) => (
                <option key={coach} value={coach}>
                  {coach}
                </option>
              ))
            ) : (
              <option value="">—</option>
            )}
          </select>
        </label>

        <button className="sr-btn sr-btn-primary rc-selector-submit" type="submit">
          <Search size={15} aria-hidden="true" />
          Show support
        </button>
      </form>

      <datalist id="rc-sample-trains">
        {sampleTrains.map((train) => (
          <option key={train.trainNumber} value={train.trainNumber}>
            {train.trainName}
          </option>
        ))}
      </datalist>

      <div className="sr-quick-trains rc-quick-trains" role="group" aria-label="Sample trains">
        {sampleTrains.map((train) => (
          <Link
            key={train.trainNumber}
            href={`/railcare?train=${train.trainNumber}&date=${journey.date}`}
            className={`sr-quick-pill${journey.train.number === train.trainNumber ? ' is-active' : ''}`}
          >
            <span className="num">{train.trainNumber}</span>
            <span className="nm">{train.trainName.split(' ')[0]}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
