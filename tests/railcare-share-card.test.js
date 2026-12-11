import { describe, expect, it } from 'vitest';
import { buildQuickHelpCard, quickHelpFields } from '../lib/railcare/share-card';

const card = buildQuickHelpCard({
  trainNumber: '12952',
  trainName: 'Tejas Rajdhani Express',
  coach: 'B2',
  nextStop: 'Vadodara Jn (BRC) · 03:45',
  date: '12 Dec 2026',
});

describe('RailCare quick-help card', () => {
  it('contains only the four selected journey facts plus a title', () => {
    expect(card.split('\n')).toHaveLength(5);
    expect(card).toContain('Train: 12952 Tejas Rajdhani Express');
    expect(card).toContain('Coach: B2');
    expect(card).toContain('Next stop: Vadodara Jn (BRC) · 03:45');
    expect(card).toContain('Date: 12 Dec 2026');
  });

  it('does not include identity, PNR, seat, preferences, or health data', () => {
    const sensitive = [
      '2458963147',
      'R Menon',
      'seat',
      'berth',
      'step-free',
      'wheelchair',
      'preference',
      'medical',
    ];
    for (const value of sensitive) {
      expect(card.toLowerCase()).not.toContain(value.toLowerCase());
    }
  });

  it('uses explicit placeholders when a field is missing', () => {
    expect(
      quickHelpFields({ trainNumber: '12952', trainName: 'Tejas Rajdhani' })
    ).toEqual({
      train: '12952 Tejas Rajdhani',
      coach: 'Not selected',
      nextStop: 'Not available',
      date: 'Not selected',
    });
  });
});
