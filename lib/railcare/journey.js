import { getDemoTrain, listDemoTrains, trackTrainLive } from '@/lib/railkit';
import { isValidTravelDate, isTrainNumber } from '@/lib/validation';
import { coverageForFacilities, supportCounts } from './coverage';
import { listFacilitiesForStations } from './facilities';
import { formatJourneyDate, todayIstDate } from './format';

function normalizeStop(stop, index) {
  return {
    index,
    code: stop.code,
    name: stop.name,
    platform: stop.platform || null,
    scheduledArrival: stop.scheduledArrival || '--:--',
    scheduledDeparture: stop.scheduledDeparture || '--:--',
    actualArrival: stop.actualArrival || stop.scheduledArrival || '--:--',
    actualDeparture: stop.actualDeparture || stop.scheduledDeparture || '--:--',
    delay: Number(stop.delay || 0),
    status: stop.status || 'upcoming',
    halt: stop.halt || null,
  };
}

function stopTime(stop) {
  return stop.scheduledArrival !== '--:--' ? stop.scheduledArrival : stop.scheduledDeparture;
}

function chooseCoach(rake = [], requested = '') {
  const coaches = rake.filter((coach) => /^[A-Z]{1,2}\d{1,2}$/.test(String(coach)));
  const selected = coaches.includes(requested) ? requested : coaches[0] || '';
  return { coaches, selected };
}

export function listSampleTrains() {
  return listDemoTrains();
}

export async function getJourney({ trainNumber, date, coach, stop: requestedStop } = {}) {
  const cleanTrain = String(trainNumber || '12952').trim();
  if (!isTrainNumber(cleanTrain)) {
    return { error: 'Train number must be 5 digits.' };
  }

  const requestedDate = String(date || '').trim();
  const journeyDate =
    isValidTravelDate(requestedDate) && !['today', 'yesterday'].includes(requestedDate)
      ? requestedDate
      : todayIstDate();
  let result = null;

  try {
    result = await trackTrainLive(cleanTrain, journeyDate);
  } catch {
    result = null;
  }

  if (!result?.success || !result.data) {
    const fallback = getDemoTrain(cleanTrain);
    if (fallback) result = { success: true, data: fallback, source: 'simulator' };
  }

  if (!result?.success || !result.data) {
    return { error: 'Journey support is unavailable for that train right now.' };
  }

  const data = result.data;
  const stops = (data.route || []).map(normalizeStop);
  if (!stops.length) return { error: 'No stops were returned for that train.' };

  const { coaches, selected: selectedCoach } = chooseCoach(data.rakeComposition || [], coach);
  const facilities = await listFacilitiesForStations(stops.map((stop) => stop.code));
  const facilitiesByStation = new Map();

  for (const facility of facilities) {
    if (!facilitiesByStation.has(facility.stationCode)) {
      facilitiesByStation.set(facility.stationCode, []);
    }
    facilitiesByStation.get(facility.stationCode).push(facility);
  }

  const stopsWithSupport = stops.map((stop) => {
    const stopFacilities = facilitiesByStation.get(stop.code) || [];
    return {
      ...stop,
      zoneCode: stopFacilities[0]?.zoneCode || null,
      facilities: stopFacilities,
      coverage: coverageForFacilities(stopFacilities),
      support: supportCounts(stopFacilities),
      time: stopTime(stop),
    };
  });

  const selectedCode = String(requestedStop || '').toUpperCase();
  const selectedStop =
    stopsWithSupport.find((stop) => stop.code === selectedCode) ||
    stopsWithSupport.find((stop) => stop.code === data.nextStation) ||
    stopsWithSupport.find((stop) => stop.status === 'upcoming') ||
    stopsWithSupport[0];

  const nextStop =
    stopsWithSupport.find((stop) => stop.code === data.nextStation) ||
    stopsWithSupport.find((stop) => stop.status === 'upcoming') ||
    stopsWithSupport[stopsWithSupport.length - 1];

  const origin = stopsWithSupport[0];
  const destination = stopsWithSupport[stopsWithSupport.length - 1];

  return {
    train: {
      number: cleanTrain,
      name: data.trainName || `Train ${cleanTrain}`,
      origin: { code: origin.code, name: origin.name },
      destination: { code: destination.code, name: destination.name },
      departureTime: data.departureTime || origin.scheduledDeparture,
      arrivalTime: data.arrivalTime || destination.scheduledArrival,
      status: data.currentStatus,
      delayMinutes: Number(data.delayMinutes || 0),
      lastReportedStation: data.lastReportedStation,
      nextStation: data.nextStation,
      rake: data.rakeComposition || [],
    },
    date: journeyDate,
    dateLabel: formatJourneyDate(journeyDate),
    source: result.source || 'simulator',
    isSampleRoute: result.source !== 'railkit-live',
    coaches,
    coach: selectedCoach,
    stops: stopsWithSupport,
    selectedStop,
    nextStop: nextStop
      ? {
          code: nextStop.code,
          name: nextStop.name,
          time: nextStop.time,
        }
      : null,
  };
}
