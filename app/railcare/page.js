import Link from 'next/link';
import PageShell from '@/components/PageShell';
import RailCareWorkbench from '@/components/railcare/RailCareWorkbench';
import { getCurrentUser } from '@/lib/auth/session';
import { getJourney, listSampleTrains } from '@/lib/railcare/journey';
import { getBoardingGuide } from '@/lib/railcare/facilities';
import { getPreferences } from '@/lib/railcare/preferences';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'RailCare · Passenger support',
  description:
    'Journey-aware station health, accessibility, and passenger assistance information across a selected train route.',
};

export default async function RailCarePage({ searchParams }) {
  const params = await searchParams;

  let user = null;
  try {
    user = await getCurrentUser();
  } catch {
    user = null;
  }

  let journey = null;
  try {
    journey = await getJourney({
      trainNumber: params.train,
      date: params.date,
      coach: params.coach,
      stop: params.stop,
    });
  } catch (error) {
    console.error('RailCare page failed to load journey:', error);
    journey = { error: 'Journey support is temporarily unavailable.' };
  }

  let preferences = null;
  let boardingGuide = null;
  if (journey && !journey.error) {
    if (user) {
      try {
        preferences = await getPreferences(user.userId);
      } catch {
        preferences = null;
      }
    }
    try {
      boardingGuide = await getBoardingGuide({
        trainNumber: journey.train.number,
        stationCode: journey.selectedStop.code,
        coachCode: journey.coach,
      });
    } catch {
      boardingGuide = null;
    }
  }

  return (
    <PageShell user={user}>
      {journey?.error ? (
        <div className="site-page rc-page">
          <header className="site-page-head">
            <span className="sr-label">Passenger support</span>
            <h1>RailCare</h1>
            <p>{journey.error}</p>
          </header>
          <div className="rc-empty rc-error-panel">
            <strong>The support directory could not be loaded.</strong>
            <span>Try the sample journey or return to the directory.</span>
            <div className="rc-error-actions">
              <Link className="rail-btn-primary" href="/railcare?train=12952">
                Open sample journey
              </Link>
              <Link className="sr-textbtn" href="/railcare/directory">
                Browse station directory
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <RailCareWorkbench
          journey={journey}
          sampleTrains={listSampleTrains()}
          preferences={preferences}
          boardingGuide={boardingGuide}
        />
      )}
    </PageShell>
  );
}
