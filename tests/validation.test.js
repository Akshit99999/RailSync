import { describe, expect, it } from 'vitest';
import {
  isPnr,
  isStationCode,
  isTrainNumber,
  isValidBoardHours,
  isValidTravelDate,
  normalizeStationCode,
} from '../lib/validation';

describe('train numbers', () => {
  it('accepts exactly five digits', () => {
    expect(isTrainNumber('12952')).toBe(true);
    expect(isTrainNumber('00001')).toBe(true);
  });

  it('rejects short, long, or non-numeric values', () => {
    expect(isTrainNumber('1295')).toBe(false);
    expect(isTrainNumber('129521')).toBe(false);
    expect(isTrainNumber('12A52')).toBe(false);
    expect(isTrainNumber('')).toBe(false);
  });
});

describe('PNRs', () => {
  it('accepts exactly ten digits', () => {
    expect(isPnr('2458910243')).toBe(true);
  });

  it('rejects other lengths', () => {
    expect(isPnr('245891024')).toBe(false);
    expect(isPnr('24589102431')).toBe(false);
  });
});

describe('station codes', () => {
  it('normalises case and validates 2-6 letters', () => {
    expect(normalizeStationCode(' ndls ')).toBe('NDLS');
    expect(isStationCode('ndls')).toBe(true);
    expect(isStationCode('MMCT')).toBe(true);
    expect(isStationCode('N')).toBe(false);
    expect(isStationCode('NDLS1')).toBe(false);
  });
});

describe('station board window', () => {
  it('only allows supported lookahead windows', () => {
    expect(isValidBoardHours(2)).toBe(true);
    expect(isValidBoardHours('4')).toBe(true);
    expect(isValidBoardHours(8)).toBe(true);
    expect(isValidBoardHours(3)).toBe(false);
  });
});

describe('travel dates', () => {
  it('accepts relative and DD-MM-YYYY dates', () => {
    expect(isValidTravelDate('today')).toBe(true);
    expect(isValidTravelDate('yesterday')).toBe(true);
    expect(isValidTravelDate('14-09-2026')).toBe(true);
  });

  it('rejects other formats', () => {
    expect(isValidTravelDate('2026-09-14')).toBe(false);
    expect(isValidTravelDate('')).toBe(false);
  });

  it('rejects dates that do not exist on the calendar', () => {
    expect(isValidTravelDate('31-02-2026')).toBe(false);
    expect(isValidTravelDate('14-13-2026')).toBe(false);
    expect(isValidTravelDate('29-02-2025')).toBe(false);
    expect(isValidTravelDate('29-02-2028')).toBe(true);
  });
});
