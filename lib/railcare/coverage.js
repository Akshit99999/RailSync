import { COVERAGE_NEEDS, NEEDS } from './constants';

export function facilityMatchesNeed(facility, need) {
  const rule = NEEDS[need];
  if (!rule || !facility) return false;

  const typeMatch = Array.isArray(rule.types) && rule.types.includes(facility.type);
  const tagMatch =
    Array.isArray(rule.tags) &&
    rule.tags.some((tag) => Array.isArray(facility.tags) && facility.tags.includes(tag));

  return Boolean(typeMatch || tagMatch);
}

export function coverageForFacilities(facilities = []) {
  const active = facilities.filter((facility) => facility.active !== false);
  const needs = COVERAGE_NEEDS.map((need) => {
    const matches = active.filter((facility) => facilityMatchesNeed(facility, need));
    return {
      need,
      label: NEEDS[need].label,
      met: matches.length > 0,
      count: matches.length,
    };
  });
  const met = needs.filter((item) => item.met).length;
  const state = met === needs.length ? 'covered' : met > 0 ? 'partial' : 'none';

  return {
    state,
    met,
    total: needs.length,
    facilities: active.length,
    needs,
    gaps: needs.filter((item) => !item.met).map((item) => item.need),
  };
}

export function coverageLabel(coverage) {
  if (!coverage) return 'Coverage unavailable';
  if (coverage.state === 'covered') return `All ${coverage.total} needs listed`;
  if (coverage.state === 'partial') return `${coverage.met} of ${coverage.total} needs listed`;
  return 'No RailCare listings';
}

export function coverageTone(coverage) {
  if (!coverage) return 'grey';
  if (coverage.state === 'covered') return 'green';
  if (coverage.state === 'partial') return 'amber';
  return 'grey';
}

export function supportCounts(facilities = []) {
  const counts = {
    medical: 0,
    accessibility: 0,
    assistance: 0,
    other: 0,
  };

  for (const facility of facilities) {
    if (facility.active === false) continue;
    if (['medical_room', 'first_aid'].includes(facility.type)) counts.medical += 1;
    else if (['lift', 'ramp', 'accessible_toilet', 'accessible_entrance'].includes(facility.type)) {
      counts.accessibility += 1;
    } else if (['help_desk', 'wheelchair_assistance'].includes(facility.type)) {
      counts.assistance += 1;
    } else {
      counts.other += 1;
    }
  }

  return counts;
}

export function gapCopy(stationName, need) {
  const label = NEEDS[need]?.label || 'Support';
  return `No ${label.toLowerCase()} is listed for ${stationName}. This is a coverage gap, not confirmation that the facility does not exist.`;
}
