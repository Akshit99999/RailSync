const IST_TIME_ZONE = 'Asia/Kolkata';

function parseDatabaseDate(value) {
  if (!value) return null;
  if (value instanceof Date) return value;
  const raw = String(value).trim();
  if (!raw) return null;
  const normalized = raw.includes('T') ? raw : raw.replace(' ', 'T');
  // MySQL returns TIMESTAMP columns as wall-clock strings in the connection time zone
  // (the database runs on IST here), so naive values are IST, not UTC.
  const withZone = /Z$|[+-]\d{2}:?\d{2}$/.test(normalized)
    ? normalized
    : /^\d{4}-\d{2}-\d{2}$/.test(normalized)
      ? `${normalized}T00:00:00+05:30`
      : `${normalized}+05:30`;
  const parsed = new Date(withZone);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatDate(value) {
  const parsed = parseDatabaseDate(value);
  if (!parsed) return null;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: IST_TIME_ZONE,
  }).format(parsed);
}

export function formatDateTime(value) {
  const parsed = parseDatabaseDate(value);
  if (!parsed) return null;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: IST_TIME_ZONE,
  }).format(parsed);
}

export function formatLastVerified(value) {
  const date = formatDate(value);
  return date ? `Verified ${date}` : 'Not verified';
}

export function formatJourneyDate(value) {
  if (!value || value === 'today' || value === 'yesterday') {
    return formatDate(new Date());
  }

  const match = String(value).match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (!match) return formatDate(value) || String(value);

  const [, day, month, year] = match;
  const parsed = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day), 12));
  return formatDate(parsed) || String(value);
}

export function todayIstDate() {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: IST_TIME_ZONE,
  }).formatToParts(now);
  const get = (type) => parts.find((part) => part.type === type)?.value;
  return `${get('day')}-${get('month')}-${get('year')}`;
}

export function formatTime(value) {
  if (!value || value === '--:--' || value === 'N/A') return '—';
  return String(value);
}

export function formatCoverageCount(count, total) {
  if (!count) return 'No listings';
  if (count === total) return `All ${total} needs listed`;
  return `${count} of ${total} needs listed`;
}
