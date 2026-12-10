export const TRAIN_NUMBER_PATTERN = /^\d{5}$/;
export const PNR_PATTERN = /^\d{10}$/;
export const STATION_CODE_PATTERN = /^[A-Z]{2,6}$/;
const DATE_PATTERN = /^\d{2}-\d{2}-\d{4}$/;

export function isTrainNumber(value) {
  return TRAIN_NUMBER_PATTERN.test(String(value || '').trim());
}

export function isPnr(value) {
  return PNR_PATTERN.test(String(value || '').trim());
}

export function normalizeStationCode(value) {
  return String(value || '').trim().toUpperCase();
}

export function isStationCode(value) {
  return STATION_CODE_PATTERN.test(normalizeStationCode(value));
}

export function isValidBoardHours(value) {
  return [2, 4, 8].includes(Number(value));
}

export function isValidTravelDate(value) {
  const raw = String(value || '');
  if (raw === 'today' || raw === 'yesterday') return true;
  if (!DATE_PATTERN.test(raw)) return false;

  // Reject dates the pattern allows but the calendar does not (31-02, month 13).
  const [day, month, year] = raw.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}
