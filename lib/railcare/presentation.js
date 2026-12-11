import {
  ACCESS_TAG_LABELS,
  FACILITY_STATUS_LABELS,
  FACILITY_TYPE_LABELS,
} from './constants';
import { formatDate } from './format';

export function facilityTypeLabel(type) {
  return FACILITY_TYPE_LABELS[type] || 'Passenger service';
}

export function accessTagLabel(tag) {
  return ACCESS_TAG_LABELS[tag] || tag;
}

export function facilityStatusLabel(status) {
  return FACILITY_STATUS_LABELS[status] || 'Availability unknown';
}

export function facilityState(facility) {
  const verified = Boolean(facility?.verification?.isVerified);
  const verifiedDate = formatDate(facility?.verification?.lastVerifiedAt);

  if (!verified) {
    return {
      tone: 'amber',
      label: facility?.isSample ? 'SAMPLE · NOT VERIFIED' : 'UNVERIFIED LISTING',
    };
  }

  if (facility.status === 'available') {
    return {
      tone: 'green',
      label: verifiedDate ? `VERIFIED AVAILABLE · ${verifiedDate}` : 'VERIFIED AVAILABLE',
    };
  }
  if (facility.status === 'limited') {
    return {
      tone: 'amber',
      label: verifiedDate ? `VERIFIED LIMITED · ${verifiedDate}` : 'VERIFIED LIMITED',
    };
  }
  if (facility.status === 'unavailable') {
    return {
      tone: 'red',
      label: verifiedDate ? `VERIFIED UNAVAILABLE · ${verifiedDate}` : 'VERIFIED UNAVAILABLE',
    };
  }
  return { tone: 'grey', label: 'VERIFIED · AVAILABILITY UNKNOWN' };
}

export function facilityLocation(facility) {
  if (!facility) return 'Location not listed';
  if (facility.platform) return `Platform ${facility.platform}`;
  if (facility.zone) return facility.zone;
  return 'Location not listed';
}

export function groupFacilitiesByZone(facilities = []) {
  const groups = new Map();

  for (const facility of facilities) {
    const zone = facility.zone || 'Other station areas';
    if (!groups.has(zone)) groups.set(zone, []);
    groups.get(zone).push(facility);
  }

  const order = (zone) => {
    if (/concourse|entrance/i.test(zone)) return 0;
    if (/platform/i.test(zone)) return 1;
    return 2;
  };

  return [...groups.entries()]
    .sort(([a], [b]) => order(a) - order(b) || a.localeCompare(b))
    .map(([zone, items]) => ({
      zone,
      facilities: items.sort((a, b) => {
        if (a.platform && b.platform) return a.platform.localeCompare(b.platform);
        return a.name.localeCompare(b.name);
      }),
    }));
}

export function reportStatusTone(status) {
  if (status === 'resolved') return 'green';
  if (status === 'rejected') return 'red';
  if (status === 'reviewing') return 'amber';
  return 'amber';
}
