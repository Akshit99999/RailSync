import { describe, expect, it } from 'vitest';
import {
  coverageForFacilities,
  coverageLabel,
  facilityMatchesNeed,
  supportCounts,
} from '../lib/railcare/coverage';

const facilities = [
  { type: 'medical_room', tags: ['medical', 'step_free'], active: true },
  { type: 'help_desk', tags: ['staffed'], active: true },
  { type: 'lift', tags: ['lift', 'step_free'], active: true },
  { type: 'accessible_toilet', tags: ['accessible_toilet', 'step_free'], active: true },
  { type: 'wheelchair_assistance', tags: ['wheelchair_assistance'], active: true },
];

describe('RailCare coverage', () => {
  it('treats a station with all five minimum needs as covered', () => {
    const coverage = coverageForFacilities(facilities);
    expect(coverage.state).toBe('covered');
    expect(coverage.met).toBe(5);
    expect(coverage.gaps).toEqual([]);
    expect(coverageLabel(coverage)).toBe('All 5 needs listed');
  });

  it('reports the missing needs without inferring absence', () => {
    const coverage = coverageForFacilities(facilities.slice(0, 2));
    expect(coverage.state).toBe('partial');
    expect(coverage.gaps).toEqual(['accessible_toilet', 'wheelchair']);
    expect(coverageLabel(coverage)).toBe('3 of 5 needs listed');
  });

  it('treats an empty station as having no listings', () => {
    const coverage = coverageForFacilities([]);
    expect(coverage.state).toBe('none');
    expect(coverageLabel(coverage)).toBe('No RailCare listings');
  });

  it('matches a step-free need through either an access type or a tag', () => {
    expect(facilityMatchesNeed({ type: 'lift', tags: [] }, 'step_free')).toBe(true);
    expect(
      facilityMatchesNeed({ type: 'accessible_entrance', tags: ['step_free'] }, 'step_free')
    ).toBe(true);
    expect(facilityMatchesNeed({ type: 'help_desk', tags: [] }, 'step_free')).toBe(false);
  });

  it('groups support counts for the route ribbon', () => {
    expect(supportCounts(facilities)).toEqual({
      medical: 1,
      accessibility: 2,
      assistance: 2,
      other: 0,
    });
  });
});
