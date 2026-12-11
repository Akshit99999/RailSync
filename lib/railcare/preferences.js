import { query } from '@/lib/mysql';

export const DEFAULT_PREFERENCES = {
  stepFree: false,
  liftRequired: false,
  wheelchairAssistance: false,
  hearingSupport: false,
  visualSupport: false,
  extraBoardingMinutes: 0,
};

function asBoolean(value) {
  return value === true || value === 1 || value === '1';
}

function mapPreferences(row) {
  if (!row) return { ...DEFAULT_PREFERENCES, saved: false };

  return {
    stepFree: asBoolean(row.step_free),
    liftRequired: asBoolean(row.lift_required),
    wheelchairAssistance: asBoolean(row.wheelchair_assistance),
    hearingSupport: asBoolean(row.hearing_support),
    visualSupport: asBoolean(row.visual_support),
    extraBoardingMinutes: Number(row.extra_boarding_minutes || 0),
    saved: true,
    updatedAt: row.updated_at || null,
  };
}

export async function getPreferences(userId) {
  const rows = await query(
    `SELECT step_free, lift_required, wheelchair_assistance, hearing_support,
            visual_support, extra_boarding_minutes, updated_at
       FROM railcare_preferences
      WHERE user_id = ?
      LIMIT 1`,
    [userId]
  );
  return mapPreferences(rows[0]);
}

export async function savePreferences(userId, values) {
  await query(
    `INSERT INTO railcare_preferences
      (user_id, step_free, lift_required, wheelchair_assistance, hearing_support,
       visual_support, extra_boarding_minutes)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       step_free = VALUES(step_free),
       lift_required = VALUES(lift_required),
       wheelchair_assistance = VALUES(wheelchair_assistance),
       hearing_support = VALUES(hearing_support),
       visual_support = VALUES(visual_support),
       extra_boarding_minutes = VALUES(extra_boarding_minutes)`,
    [
      userId,
      values.stepFree ? 1 : 0,
      values.liftRequired ? 1 : 0,
      values.wheelchairAssistance ? 1 : 0,
      values.hearingSupport ? 1 : 0,
      values.visualSupport ? 1 : 0,
      values.extraBoardingMinutes,
    ]
  );

  return getPreferences(userId);
}

// Only these fields may be copied into a report when the passenger explicitly opts in.
export function preferenceSnapshot(preferences) {
  return {
    stepFree: Boolean(preferences?.stepFree),
    liftRequired: Boolean(preferences?.liftRequired),
    wheelchairAssistance: Boolean(preferences?.wheelchairAssistance),
    hearingSupport: Boolean(preferences?.hearingSupport),
    visualSupport: Boolean(preferences?.visualSupport),
    extraBoardingMinutes: Number(preferences?.extraBoardingMinutes || 0),
  };
}
