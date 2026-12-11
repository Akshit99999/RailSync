import Link from 'next/link';
import { Search, TrainFront } from 'lucide-react';

export default function JourneySelector({ journey, sampleTrains }) {
  return (
    <section className="rc-selector-section" aria-labelledby="rc-selector-title">
      <div className="rc-section-head">
        <div>
          <span className="sr-label">Journey lookup</span>
          <h2 id="rc-selector-title">Choose a train and coach</h2>
        </div>
        <Link className="sr-textbtn" href="/railcare/directory">
          Open the station directory
        </Link>
      </div>

      <form className="rc-selector" action="/railcare" method="get">
        <label className="rc-field">
          <span className="sr-label">Train number</span>
          <span className="rc-field-input">
            <TrainFront size={16} aria-hidden="true" />
            <input
              name="train"
              defaultValue={journey.train.number}
              list="rc-sample-trains"
              inputMode="numeric"
              maxLength={5}
              pattern="[0-9]{5}"
              placeholder="e.g. 12952"
              aria-describedby="rc-train-hint"
              required
            />
          </span>
          <small id="rc-train-hint">Five digits. Sample trains are listed below.</small>
        </label>

        <label className="rc-field">
          <span className="sr-label">Journey date</span>
          <input
            className="rc-text-input"
            name="date"
            defaultValue={journey.date}
            placeholder="DD-MM-YYYY"
            inputMode="numeric"
            maxLength={10}
            required
          />
          <small>Use DD-MM-YYYY. The route itself is a sample timetable.</small>
        </label>

        <label className="rc-field">
          <span className="sr-label">Coach</span>
          <select name="coach" defaultValue={journey.coach}>
            {journey.coaches.length ? (
              journey.coaches.map((coach) => (
                <option key={coach} value={coach}>
                  {coach}
                </option>
              ))
            ) : (
              <option value="">No coach list</option>
            )}
          </select>
          <small>Used for coach-aware boarding guidance where it exists.</small>
        </label>

        <button className="rail-btn-primary rc-selector-submit" type="submit">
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

      <div className="rc-sample-trains">
        <span className="sr-label">Sample trains</span>
        {sampleTrains.map((train) => (
          <Link
            key={train.trainNumber}
            href={`/railcare?train=${train.trainNumber}&date=${journey.date}`}
          >
            <span className="rc-code">{train.trainNumber}</span>
            {train.trainName}
          </Link>
        ))}
      </div>
    </section>
  );
}
