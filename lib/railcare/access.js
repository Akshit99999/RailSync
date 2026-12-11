import { accessTagLabel } from './presentation';

export function matchPreferences(facility, preferences) {
  if (!facility || !preferences) return { matched: false, reasons: [] };

  const tags = Array.isArray(facility.tags) ? facility.tags : [];
  const reasons = [];

  if (preferences.stepFree && tags.includes('step_free')) {
    reasons.push('Step-free');
  }
  if (preferences.liftRequired && (facility.type === 'lift' || tags.includes('lift'))) {
    reasons.push('Lift');
  }
  if (
    preferences.wheelchairAssistance &&
    (facility.type === 'wheelchair_assistance' || tags.includes('wheelchair_assistance'))
  ) {
    reasons.push('Wheelchair assistance');
  }
  if (preferences.hearingSupport && tags.includes('hearing_support')) {
    reasons.push(accessTagLabel('hearing_support'));
  }
  if (preferences.visualSupport && tags.includes('visual_support')) {
    reasons.push(accessTagLabel('visual_support'));
  }

  return { matched: reasons.length > 0, reasons };
}
