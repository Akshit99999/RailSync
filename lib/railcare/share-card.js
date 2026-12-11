/**
 * The shared card contains only the four journey facts a trusted contact
 * needs. Do not add names, PNRs, seat numbers, preferences, or health data.
 */
export function buildQuickHelpCard({ trainNumber, trainName, coach, nextStop, date }) {
  const trainLabel = [trainNumber, trainName].filter(Boolean).join(' ');
  return [
    'RailCare journey card',
    `Train: ${trainLabel || 'Not selected'}`,
    `Coach: ${coach || 'Not selected'}`,
    `Next stop: ${nextStop || 'Not available'}`,
    `Date: ${date || 'Not selected'}`,
  ].join('\n');
}

export function quickHelpFields({ trainNumber, trainName, coach, nextStop, date }) {
  return {
    train: [trainNumber, trainName].filter(Boolean).join(' '),
    coach: coach || 'Not selected',
    nextStop: nextStop || 'Not available',
    date: date || 'Not selected',
  };
}
