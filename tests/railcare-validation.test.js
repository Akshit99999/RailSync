import { describe, expect, it } from 'vitest';
import {
  normalizeFilters,
  validatePreferences,
  validateReportInput,
} from '../lib/railcare/validation';

describe('RailCare directory filters', () => {
  it('normalizes valid filter values', () => {
    expect(
      normalizeFilters({
        q: '  platform lift  ',
        station: 'brc',
        type: 'lift',
        platform: '1',
        need: 'step_free',
        status: 'available',
        page: '3',
      })
    ).toMatchObject({
      q: 'platform lift',
      station: 'BRC',
      type: 'lift',
      platform: '1',
      need: 'step_free',
      status: 'available',
      page: 3,
    });
  });

  it('drops unsupported values and clamps invalid pages', () => {
    expect(
      normalizeFilters({
        station: 'not a code',
        type: 'diagnosis',
        need: 'constructor',
        status: 'sometimes',
        page: '-2',
      })
    ).toMatchObject({
      station: '',
      type: '',
      need: '',
      status: '',
      page: 1,
    });
  });
});

describe('RailCare preferences', () => {
  it('accepts the supported boarding-time options', () => {
    expect(
      validatePreferences({
        stepFree: 'on',
        liftRequired: true,
        extraBoardingMinutes: 30,
        hearingSupport: 'true',
      })
    ).toEqual({
      values: {
        stepFree: true,
        liftRequired: true,
        wheelchairAssistance: false,
        hearingSupport: true,
        visualSupport: false,
        extraBoardingMinutes: 30,
      },
    });
  });

  it('rejects unsupported boarding-time values', () => {
    expect(validatePreferences({ extraBoardingMinutes: 20 }).error).toMatch(/0, 15, 30/i);
  });
});

describe('RailCare report input', () => {
  it('accepts a missing-facility report', () => {
    expect(
      validateReportInput({
        stationCode: 'brc',
        reportType: 'missing',
        facilityType: 'accessible_toilet',
        details: 'No accessible toilet was visible near Platform 1.',
      })
    ).toEqual({
      values: {
        stationCode: 'BRC',
        reportType: 'missing',
        details: 'No accessible toilet was visible near Platform 1.',
        facilityId: null,
        facilityType: 'accessible_toilet',
        sharePreferences: false,
      },
    });
  });

  it('requires a facility for an availability report', () => {
    expect(
      validateReportInput({
        stationCode: 'BRC',
        reportType: 'unavailable',
        details: 'The medical room was locked during station hours.',
      }).error
    ).toMatch(/choose the facility/i);
  });

  it('rejects short details and invalid stations', () => {
    expect(
      validateReportInput({
        stationCode: 'N1',
        reportType: 'other',
        details: 'This description is long enough to pass the length check.',
      }).error
    ).toMatch(/station code/i);

    expect(
      validateReportInput({
        stationCode: 'BRC',
        reportType: 'other',
        details: 'short',
      }).error
    ).toMatch(/at least 10 characters/i);
  });
});
