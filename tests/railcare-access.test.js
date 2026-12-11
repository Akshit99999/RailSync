import { describe, expect, it } from 'vitest';
import { matchPreferences } from '../lib/railcare/access';

const preferences = {
  stepFree: true,
  liftRequired: true,
  wheelchairAssistance: false,
  hearingSupport: false,
  visualSupport: false,
};

describe('RailCare preference matching', () => {
  it('highlights a facility that meets multiple saved preferences', () => {
    const match = matchPreferences(
      { type: 'lift', tags: ['lift', 'step_free'] },
      preferences
    );
    expect(match.matched).toBe(true);
    expect(match.reasons).toEqual(['Step-free', 'Lift']);
  });

  it('does not highlight an unrelated facility', () => {
    expect(matchPreferences({ type: 'help_desk', tags: ['staffed'] }, preferences)).toEqual({
      matched: false,
      reasons: [],
    });
  });

  it('does not match when no preferences are saved', () => {
    expect(matchPreferences({ type: 'lift', tags: ['lift'] }, null).matched).toBe(false);
  });
});
