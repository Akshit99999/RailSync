import { isStationCode, normalizeStationCode } from '../validation';
import {
  ACCESS_TAGS,
  COVERAGE_STATUSES,
  EXTRA_BOARDING_OPTIONS,
  FACILITY_STATUSES,
  FACILITY_TYPES,
  MAX_REPORT_DETAILS,
  NEEDS,
  REPORT_TYPES,
  VERIFICATION_STATUSES,
} from './constants';

export function normalizeText(value, maxLength = 255) {
  return String(value ?? '').trim().slice(0, maxLength);
}

export function toBoolean(value) {
  return value === true || value === 1 || value === '1' || value === 'true' || value === 'on';
}

export function parsePage(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 1 ? Math.floor(parsed) : 1;
}

export function isFacilityType(value) {
  return FACILITY_TYPES.includes(String(value || ''));
}

export function isFacilityStatus(value) {
  return FACILITY_STATUSES.includes(String(value || ''));
}

export function isVerificationStatus(value) {
  return VERIFICATION_STATUSES.includes(String(value || ''));
}

export function isAccessTag(value) {
  return ACCESS_TAGS.includes(String(value || ''));
}

export function isCoverageStatus(value) {
  return COVERAGE_STATUSES.includes(String(value || ''));
}

export function isReportType(value) {
  return REPORT_TYPES.includes(String(value || ''));
}

export function isFacilityId(value) {
  return /^[A-Za-z0-9_-]{3,40}$/.test(String(value || ''));
}

export function isPlatformNumber(value) {
  return /^[A-Za-z0-9-]{1,5}$/.test(String(value || ''));
}

export function normalizeFilters(input = {}) {
  const rawStation = normalizeStationCode(input.station);
  const station = isStationCode(rawStation) ? rawStation : '';
  const need = Object.hasOwn(NEEDS, input.need) ? input.need : '';
  const type = isFacilityType(input.type) ? input.type : '';
  const status = isFacilityStatus(input.status) ? input.status : '';

  return {
    q: normalizeText(input.q, 100),
    station,
    type,
    platform: isPlatformNumber(input.platform) ? normalizeText(input.platform, 5) : '',
    need,
    status,
    page: parsePage(input.page),
  };
}

export function validatePreferences(input = {}) {
  const extraBoardingMinutes = Number(
    input.extraBoardingMinutes ?? input.extra_boarding_minutes ?? 0
  );

  if (!EXTRA_BOARDING_OPTIONS.includes(extraBoardingMinutes)) {
    return {
      error: 'Extra boarding time must be 0, 15, 30, or 45 minutes.',
    };
  }

  return {
    values: {
      stepFree: toBoolean(input.stepFree ?? input.step_free),
      liftRequired: toBoolean(input.liftRequired ?? input.lift_required),
      wheelchairAssistance: toBoolean(
        input.wheelchairAssistance ?? input.wheelchair_assistance
      ),
      hearingSupport: toBoolean(input.hearingSupport ?? input.hearing_support),
      visualSupport: toBoolean(input.visualSupport ?? input.visual_support),
      extraBoardingMinutes,
    },
  };
}

export function validateReportInput(input = {}) {
  const stationCode = normalizeStationCode(input.stationCode ?? input.station);
  const reportType = String(input.reportType ?? input.report_type ?? '').trim();
  const details = normalizeText(input.details, MAX_REPORT_DETAILS);
  const facilityId = normalizeText(input.facilityId ?? input.facility_id, 40);
  const facilityType = normalizeText(input.facilityType ?? input.facility_type, 32);
  const sharePreferences = toBoolean(input.sharePreferences ?? input.share_preferences);

  if (!isStationCode(stationCode)) {
    return { error: 'A valid station code is required.' };
  }
  if (!isReportType(reportType)) {
    return { error: 'Choose a valid report type.' };
  }
  if (details.length < 10) {
    return { error: 'Please add at least 10 characters describing the issue.' };
  }
  if (reportType === 'missing') {
    if (!isFacilityType(facilityType)) {
      return { error: 'Choose the facility type that is missing.' };
    }
  } else if (!isFacilityId(facilityId)) {
    return { error: 'Choose the facility this report is about.' };
  }
  if (facilityId && !isFacilityId(facilityId)) {
    return { error: 'Invalid facility reference.' };
  }

  return {
    values: {
      stationCode,
      reportType,
      details,
      facilityId: facilityId || null,
      facilityType: reportType === 'missing' ? facilityType : null,
      sharePreferences,
    },
  };
}
